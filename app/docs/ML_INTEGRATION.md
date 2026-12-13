# How the model is connected

The browser only calls the Node backend. The backend forwards a fixed list of
read-only requests to the Python service (`EVOS_ML_URL`, default
`http://127.0.0.1:8000`, 15 s timeout).

| App page | Backend request | What happens |
|---|---|---|
| Home, Network | `GET /api/v1/ml/infer-network?at=` | The model runs for all 8 research stations |
| Load forecast, Stations and chargers | `GET /api/v1/ml/infer/{station}?at=` | The model runs for one station |
| Home, How it works, Load forecast | `GET /api/v1/ml/evaluation` | Test results |
| Driver: India stations | `GET /api/v1/ml/stations`, `coverage` | Station registry |

`infer` is real inference: the service rebuilds the station's previous seven days
as they were known at `at`, runs the saved model and returns the forecast, what
actually happened, and how long it took. Only the November and December 2024 test
months are accepted, so the model is never shown on data it learned from.

## The station register

| Request | Effect |
|---|---|
| `GET /api/v1/register` | All stations and chargers (samples until you save) |
| `PUT /api/v1/register/{id}` | Add or replace one station, validated on the server |
| `DELETE /api/v1/register/{id}` | Remove one station |

Stored in `backend/data/register.json` (override with `EVOS_REGISTER_PATH`,
not committed). There is no authentication.

## When something is off

| The app says | Do this |
|---|---|
| The forecasting service is off | `python scripts/start_api.py` in `ml/` |
| The research data is not downloaded | `python scripts/get_data.py` in `ml/` |
