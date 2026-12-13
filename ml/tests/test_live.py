import numpy as np
import pandas as pd
import pytest

from evos_ml import live
from evos_ml.forecaster import ForecastError


def test_connected_counts_sessions_open_at_that_moment():
    day = pd.Timestamp("2024-01-01")
    feed = live.Feed(
        view=None,
        published=None,
        starts=np.array([day, day + pd.Timedelta("1h")], dtype="datetime64[ns]"),
        ends=np.array(
            [day + pd.Timedelta("90min"), day + pd.Timedelta("3h")],
            dtype="datetime64[ns]",
        ),
        info={},
    )
    counts = [live.connected(feed, day + pd.Timedelta(h)) for h in ("30min", "70min", "2h", "4h")]
    assert counts == [1, 2, 1, 0]


@pytest.mark.parametrize("station", ["evos-in-1", "mpev:A7"])
def test_infer_rejects_stations_without_a_feed(station):
    with pytest.raises(ForecastError) as error:
        live.infer({"stations": {"evos-in-1": {}}}, station, pd.Timestamp("2024-12-01"))
    assert error.value.code == "unknown_station"


def test_infer_reports_missing_data(monkeypatch, tmp_path):
    monkeypatch.setenv("EVOS_ML_DATA_DIR", str(tmp_path))
    with pytest.raises(ForecastError) as error:
        live.infer({"stations": {"mpev:A1": {}}}, "mpev:A1", pd.Timestamp("2024-12-01"))
    assert error.value.code == "data_unavailable"
