"""The committed model file must load and forecast, on made-up history."""

from datetime import datetime, timedelta

from evos_ml import forecaster


def test_committed_model_forecasts_four_steps():
    bundle = forecaster.load_bundle()
    start = datetime(2024, 11, 1)
    times = [start + timedelta(minutes=15 * i) for i in range(672)]
    values = [100.0 + 50.0 * ((i % 96) / 96) for i in range(672)]

    result = forecaster.forecast_station(bundle, "mpev:A2", times, values)

    assert [p["horizon_minutes"] for p in result["predictions"]] == [15, 30, 45, 60]
    assert all(0 <= p["power_kw"] < 2000 for p in result["predictions"])
