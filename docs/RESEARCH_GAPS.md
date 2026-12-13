# Research gaps

What we ran into, what it stops, and what would close it. "No public source was
found" means within a limited search, not that none exists.

## Data

| Gap | What it blocks | What would close it |
|---|---|---|
| **No 15-minute load data from Indian stations** | Any Indian station, state or national forecast, and any test of one | Operator OCPP meter values or DISCOM smart meters at charging sites: station ID, timestamp, kW or kWh, fault flags, several months |
| **No metered multi-station dataset** | Operational approval. MP-EVData's kW is computed from sessions and assumes constant power | Metered data, for example from operators, or ACN-Data (registration needed; US workplaces) |
| **No live or recent telemetry** | Live forecasting: each forecast needs the previous 672 readings | A connector to OCPP or meter feeds |
| **No verified ID mapping** between data providers and the station directory | Attaching a history to any real Indian station | A provider's station list confirmed against directory IDs |
| **Directory is incomplete** | Claims about all of India: it holds 1,872 stations, while a third-party snapshot lists about 29,000 | An official list, or a newer sync with your own Open Charge Map key |
| **Open sources tried did not fit** | Extra training data | See the [dataset register](../ml/docs/DATASET_REGISTER.md) for each one and the reason |

## Method

| Gap | Effect | Next step |
|---|---|---|
| One city, one year, eight stations | Unknown behaviour elsewhere and across seasons | Test on a second city before claiming transfer |
| Barely ahead of a mix of simple rules (79.3 vs 80.7 kW) | The added value is mostly at 15 minutes | Try gradient boosting and a blend, judged on the same folds |
| Small residential stations do worse when unseen | The shared model does not suit every station type | Models per station type, or require local data |
| No prediction ranges | A user cannot tell a confident forecast from a shaky one | Quantile forests or conformal ranges |
| No holidays, events, weather or prices | Sudden peaks are missed | Add them where reliable data exists at forecast time |
| Unfinished sessions are estimated | Some error enters the inputs | Meter readings remove the need |

## Product

| Gap | Effect |
|---|---|
| No sign-in or roles | Cannot be exposed to a network |
| No OCPP, meter or charger control | EVOS advises; it controls nothing |
| Fleet, battery and energy screens are simulated | Not evidence about any real fleet |
| Register is a single JSON file | One operator, one machine |
| Model service is not part of the web deployment | A deployed site has no forecasts until the service is hosted |
| Analytics database (Exasol) was planned but never integrated | No database-backed analytics |

## The order we would close them

1. Get metered 15-minute data from one operator.
2. Retrain and test on it against the simple rules.
3. Connect a live feed.
4. Add sign-in, then host.
5. Add prediction ranges and calendar features.
