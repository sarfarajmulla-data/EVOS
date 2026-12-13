# EVOS: load forecasting for EV charging station companies

EVOS keeps a record of every station and charger a company runs, and uses a
machine learning model we built to forecast each station's load for the next hour.

## What you can do

EVOS has two separate areas: a company panel for station operators and a simple view for drivers.

| Area | Route | What it does |
|---|---|---|
| Home | `/#/` | What EVOS is for, with the model running live, and both entrances |
| How it works | `/#/how-it-works` | Plain-language guide: the model, the data, the limits |
| Company: Stations | `/#/app/network` | Network, station and charger records, load forecast |
| Company: Fleet charging | `/#/app/overview` | Readiness and vehicles by station, scheduler, what-if runs (sample data) |
| Company: Energy | `/#/app/energy` | Solar, storage, grid, sustainability, battery health (sample data) |
| Company: Service | `/#/app/alerts` | Alerts and charger maintenance (sample data) |
| Driver | `/#/driver` | My charge, find a charger, India public stations |

## How the parts connect

```
React app  ->  Node backend (/api/v1)  ->  Python forecasting service  ->  Random Forest
                     |
                     +-- backend/data/register.json  (your stations and chargers)
```

See [docs/ML_INTEGRATION.md](docs/ML_INTEGRATION.md) for the endpoints.

## Run it

Needs Node 22+, pnpm, Python 3.12+ and the
[EVOS_ML](https://github.com/sarfarajmulla-data/EVOS_ML) project.

In the EVOS_ML folder, install it and download the research data once
(`python scripts/train_final.py`), then start the forecasting service:

```bash
python scripts/start_api.py
```

In this folder:

```bash
pnpm install
pnpm dev
```

Open `http://localhost:8443/`. The development server includes the backend.
Without the forecasting service the app still runs and says forecasts are unavailable.

## Data

| Data | Used for | Licence |
|---|---|---|
| MP-EVData: 8 charging stations in Shanghai, 2024 (Liu et al., *Scientific Data* 13, 924, 2026) | Training, testing and every forecast | CC BY 4.0, as stated by its publisher |
| Open Charge Map: 1,872 Indian station records, snapshot 22 April 2026 | India stations list only | CC BY 4.0 |
| Your register | Your stations and chargers | Yours |
| Depot simulation | Simulator pages only | Not real data |

The repository also has optional connectors (ACN-Data, NASA POWER, PVGIS) for the
simulator; see [docs/DATA_SOURCES.md](docs/DATA_SOURCES.md). Never commit `.env` files.

## Testing

```bash
node --test backend/tests/*.test.mjs
pnpm exec tsc --noEmit -p .
pnpm run build
```

## Limitations

* Not connected to any charger. Charger states are what you record.
* Forecasts replay 2024 research data; they are not about today.
* The model is untested on Indian stations, so those get no forecast.
* The register is a single JSON file with **no sign-in**. Run it locally or on a
  private network. On serverless hosting (Vercel) the file is not kept.
* Not for billing, safety or grid decisions.

## Exasol Personal status

**BLOCKED — no Exasol integration was found in the current repository.**

Repository inspection found no Exasol driver, connection configuration, SQL schema, SQL query, load script, backend endpoint, or UI screen consuming Exasol results. The current backend reports persistence as not configured and uses in-memory/demo data plus external source connectors.

This means EVOS cannot truthfully claim current Exasol usage. To satisfy the ExaThon requirement, the project still needs a verified Exasol Personal workflow using public or synthetic data, reproducible schema/load instructions, real analytical SQL, a backend/API result path, tests, and visible evidence in the demo and deck.

## ExaThon deliverables

| Requirement | Artifact | Status |
|---|---|---|
| Problem statement | [`docs/PROBLEM_STATEMENT.md`](docs/PROBLEM_STATEMENT.md) | Present |
| Public repository | This repository | Present |
| Pitch deck PDF/PPT | [`docs/submission/PITCH_DECK_OUTLINE.md`](docs/submission/PITCH_DECK_OUTLINE.md) | Binary deck pending |
| Demo video ≤ 3 minutes | [`docs/submission/DEMO_SCRIPT.md`](docs/submission/DEMO_SCRIPT.md) | Script present; video pending |
| README | This file | Present |
| Setup and run guide | [`docs/SETUP.md`](docs/SETUP.md), [`docs/RUN_GUIDE.md`](docs/RUN_GUIDE.md) | Present |
| Deployment instructions | [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) | Present |
| MIT/Apache-2.0 license | [`LICENSE`](LICENSE) | Present |
| Exasol Personal data platform | [`docs/submission/EXATHON_CHECKLIST.md`](docs/submission/EXATHON_CHECKLIST.md) | Blocked |

## License

EVOS is released under the [MIT License](LICENSE).

## Contributing

Keep changes focused, preserve provenance labels, never commit secrets, and distinguish verified functionality from future work in documentation.
