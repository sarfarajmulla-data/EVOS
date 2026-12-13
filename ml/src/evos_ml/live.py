"""Run the saved model on request for a research station at a chosen past moment.

The history is rebuilt from charging sessions as it was known at that moment, so
the forecast is real inference, not a saved answer. It is not live telemetry: the
data is MP-EVData 2024.
"""

from __future__ import annotations

import os
import time
from dataclasses import dataclass
from datetime import datetime
from functools import lru_cache
from pathlib import Path
from typing import Any

import numpy as np
import pandas as pd

from evos_ml import forecaster
from evos_ml.data_processing.mp_evdata import load_power_series
from evos_ml.data_processing.sessions import SESSION_FILE, AsOfView, load_sessions
from evos_ml.training.multi_horizon import HISTORY, TEST_PERIOD

ROOT = Path(__file__).resolve().parents[2]
WORKBOOK = "mp_evdata/station-level-load-profile-15min.xlsx"
SESSIONS = f"mp_evdata_sessions/{SESSION_FILE}"
STEP = pd.Timedelta(minutes=15)


@dataclass(frozen=True)
class Feed:
    view: AsOfView
    published: pd.Series
    starts: np.ndarray
    ends: np.ndarray
    info: dict[str, Any]


def data_dir() -> Path:
    return Path(os.environ.get("EVOS_ML_DATA_DIR", ROOT / "data" / "raw"))


def station_info(workbook: Path) -> dict[str, dict[str, Any]]:
    """Station type, charger power and site capacity, as the publisher lists them."""
    table = pd.read_excel(workbook, sheet_name=0)
    table.columns = [str(c).strip() for c in table.columns]
    result = {}
    for _, row in table.dropna(subset=["ID"]).iterrows():
        power = [c for c in table.columns if c.startswith("Single-pile")][0]
        capacity = [c for c in table.columns if c.startswith("Capacity")][0]
        result[str(row["ID"])] = {
            "type": str(row["Charging Prototypes"]).strip(),
            "current": str(row["Equipment Type"]).strip(),
            "charger_kw": float(row[power]),
            # The publisher records 0 for one station: treat as not recorded.
            "capacity_kw": float(row[capacity]) or None,
        }
    return result


@lru_cache(maxsize=16)
def _feed(station_id: str, root: str) -> Feed:
    directory = Path(root)
    workbook, sessions_file = directory / WORKBOOK, directory / SESSIONS
    if not workbook.is_file() or not sessions_file.is_file():
        raise forecaster.ForecastError(
            "data_unavailable", "Run scripts/get_data.py to download the data"
        )
    sheet = station_id.removeprefix("mpev:")
    published = load_power_series(workbook, sheet)
    sessions = load_sessions(sessions_file, [sheet])[sheet]
    start = pd.to_datetime(sessions["Connection_Time"], errors="coerce")
    end = pd.to_datetime(sessions["Disconnection_Time"], errors="coerce")
    valid = start.notna() & end.notna() & (end > start)
    return Feed(
        view=AsOfView(sessions, published.index),
        published=published,
        starts=np.sort(start[valid].to_numpy()),
        ends=np.sort(end[valid].to_numpy()),
        info=station_info(workbook).get(sheet, {}),
    )


def connected(feed: Feed, moment: pd.Timestamp) -> int:
    """Vehicles plugged in at a moment, counted from session start and end times."""
    t = moment.to_datetime64()
    return int(
        np.searchsorted(feed.starts, t, side="right")
        - np.searchsorted(feed.ends, t, side="right")
    )


def infer(
    bundle: dict[str, Any], station_id: str, at: datetime, history_hours: int = 24
) -> dict[str, Any]:
    if station_id not in bundle["stations"] or not station_id.startswith("mpev:"):
        raise forecaster.ForecastError("unknown_station", "No data feed for this id")
    moment = pd.Timestamp(at)
    if moment.tzinfo is not None:
        raise forecaster.ForecastError("bad_timestamp", "Research times have no zone")
    feed = _feed(station_id, str(data_dir()))
    moment = moment.floor(STEP)
    index = feed.published.index
    # Only the held-out test months: the model must never be shown on data it learned from.
    first = max(index[HISTORY - 1], pd.Timestamp(TEST_PERIOD[0]))
    last = index[-1] - 4 * STEP
    if not first <= moment <= last:
        raise forecaster.ForecastError(
            "outside_replay", f"Choose a time from {first} to {last}"
        )

    started = time.perf_counter()
    window = feed.view.history(moment, HISTORY)
    result = forecaster.forecast_station(
        bundle,
        station_id,
        list(window.index.to_pydatetime()),
        window.tolist(),
    )
    elapsed = (time.perf_counter() - started) * 1000

    recent = window.iloc[-history_hours * 4 :]
    return {
        "station_id": station_id,
        "station": feed.info,
        "dataset": "MP-EVData 2024 replayed (not live telemetry)",
        "issue_time": moment.isoformat(),
        "available": {"from": first.isoformat(), "to": last.isoformat()},
        "model_name": result["model_name"],
        "model_version": result["model_version"],
        "inference_ms": round(elapsed, 1),
        "vehicles_connected": connected(feed, moment + STEP),
        "current_kw": float(window.iloc[-1]),
        "history": [
            {"interval_start": t.isoformat(), "power_kw": float(v)}
            for t, v in recent.items()
        ],
        "predictions": [
            {
                "horizon_minutes": p["horizon_minutes"],
                "interval_start": (
                    moment + pd.Timedelta(minutes=p["horizon_minutes"])
                ).isoformat(),
                "power_kw": p["power_kw"],
                "actual_kw": float(
                    feed.published[
                        moment + pd.Timedelta(minutes=p["horizon_minutes"])
                    ]
                ),
            }
            for p in result["predictions"]
        ],
    }


def warm(bundle: dict[str, Any]) -> None:
    """Read each station's sessions once, so the first request is not slow."""
    for station_id in bundle["stations"]:
        if station_id.startswith("mpev:"):
            try:
                _feed(station_id, str(data_dir()))
            except (forecaster.ForecastError, ValueError, KeyError):
                continue


def network(bundle: dict[str, Any], at: datetime) -> dict[str, Any]:
    """Every research station at one moment, with totals of the served ones."""
    stations = [
        infer(bundle, sid, at, history_hours=6)
        for sid, meta in bundle["stations"].items()
        if sid.startswith("mpev:")
        and meta["forecast_status"] == "forecast_available"
    ]
    steps = list(zip(*(s["predictions"] for s in stations), strict=True))
    return {
        "issue_time": stations[0]["issue_time"],
        "model_version": bundle["model_version"],
        "inference_ms": round(sum(s["inference_ms"] for s in stations), 1),
        "current_kw": sum(s["current_kw"] for s in stations),
        "vehicles_connected": sum(s["vehicles_connected"] for s in stations),
        "total": [
            {
                "horizon_minutes": step[0]["horizon_minutes"],
                "interval_start": step[0]["interval_start"],
                "power_kw": sum(p["power_kw"] for p in step),
                "actual_kw": sum(p["actual_kw"] for p in step),
            }
            for step in steps
        ],
        "stations": stations,
    }
