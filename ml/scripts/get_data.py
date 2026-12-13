"""Download what the saved model needs to serve forecasts. Does not train anything."""

from pathlib import Path

from evos_ml.data_processing.sessions import acquire_sessions
from evos_ml.ingestion.figshare import acquire_mp_evdata

RAW = Path(__file__).resolve().parents[1] / "data" / "raw"

if __name__ == "__main__":
    workbook, _ = acquire_mp_evdata(RAW / "mp_evdata")
    print("station loads:", workbook.name)
    print("charging sessions:", acquire_sessions(RAW / "mp_evdata_sessions").name)
    print("Done. MP-EVData is CC BY 4.0 per its publisher; do not redistribute it here.")
