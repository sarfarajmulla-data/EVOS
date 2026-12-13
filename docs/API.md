# API reference

Two HTTP services. Neither has authentication.

## Web backend (`http://localhost:8443/api`)

### Forecasting (passed through to the model service)

| Method and path | Returns |
|---|---|
| `GET /api/v1/ml/health` | service and model status |
| `GET /api/v1/ml/model` | model name, version, limits |
| `GET /api/v1/ml/infer/{station}?at=` | forecast for one research station |
| `GET /api/v1/ml/infer-network?at=` | forecast for all eight and their total |
| `GET /api/v1/ml/replay/{station}` | stored test-period example |
| `GET /api/v1/ml/evaluation` | test results |
| `GET /api/v1/ml/stations`, `/stations/{id}` | Indian station directory |
| `GET /api/v1/ml/coverage` | how many stations can be forecast |

`station` is one of `mpev:A1`, `A2`, `A3`, `A4`, `A5`, `A6`, `A9`, `A10` (with
the `mpev:` prefix). `at` is a local time from `2024-11-01T00:00` to
`2024-12-31T22:45`.

### Station register

| Method and path | Effect |
|---|---|
| `GET /api/v1/register` | all stations and chargers |
| `PUT /api/v1/register/{id}` | add or replace one station (validated) |
| `DELETE /api/v1/register/{id}` | remove one station |

### Calculations and external sources

`GET /api/v1/health`, `vehicles`, `chargers`, `sources`, `live/parameters`,
`realtime`, `stream`, `analytics/summary`, `sources/nasa-power/point`,
`sources/pvgis/series`, `sources/acn/sessions` (needs your own ACN key), and
`POST /api/v1/scheduler/plan`, `energy/dispatch`, `scenarios/run`.

## Model service (`http://127.0.0.1:8000`)

Interactive documentation is at `/docs` while it runs.

| Method and path | Purpose |
|---|---|
| `GET /v1/infer/{station}`, `/v1/infer-network` | replayed inference |
| `POST /v1/forecast/station`, `/batch`, `/network` | forecast from history you supply |
| `GET /v1/model`, `/v1/evaluation`, `/v1/replay/{station}` | model information |
| `GET /v1/stations`, `/v1/stations/{id}`, `/v1/coverage` | directory |
| `GET /health` | status |

`/predict`, `/v1/predict` and `/v1/session-energy/*` belong to earlier
experiments whose model files are not included; they report "not available".
In `/health`, the model used by the app is listed under `forecaster`.

## Example

`GET /v1/infer/mpev:A2?at=2024-11-20T09:00` (history shortened here):

```json
{
  "station_id": "mpev:A2",
  "station": {"type": "Taxi Demonstration Station", "current": "DC",
              "charger_kw": 60.0, "capacity_kw": 4500.0},
  "dataset": "MP-EVData 2024 replayed (not live telemetry)",
  "issue_time": "2024-11-20T09:00:00",
  "model_name": "random_forest",
  "model_version": "evos-mh-1.2.0",
  "inference_ms": 114.6,
  "vehicles_connected": 12,
  "current_kw": 402.6,
  "history": [{"interval_start": "2024-11-20T09:00:00", "power_kw": 402.6}],
  "predictions": [
    {"horizon_minutes": 15, "power_kw": 310.9, "actual_kw": 306.7},
    {"horizon_minutes": 30, "power_kw": 266.0, "actual_kw": 229.8},
    {"horizon_minutes": 45, "power_kw": 240.5, "actual_kw": 227.1},
    {"horizon_minutes": 60, "power_kw": 233.5, "actual_kw": 243.1}
  ]
}
```

Forecasting from your own readings: send at least seven days of 15-minute values
to `POST /v1/forecast/station`; the exact fields are shown at `/docs`. A result
for a station unlike the training stations is untested.
