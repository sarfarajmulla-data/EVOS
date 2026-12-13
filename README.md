# EVOS — understand what your charging network may need next

**Electric Vehicles Operations & Sustainability** brings station-load
forecasting, a charging-station directory, and EV operations simulations into
one web app, with a separate, simpler view for drivers.

[![CI](https://github.com/sarfarajmulla-data/EVOS/actions/workflows/ci.yml/badge.svg)](https://github.com/sarfarajmulla-data/EVOS/actions/workflows/ci.yml)

![EVOS home page showing the station network and a research forecast](docs/images/home.png)

> **Important:** Forecasting is a research feature, not a live operational
> service. The model uses session-derived data from eight stations in Shanghai
> during 2024; the app can replay those historical forecasts, but it does not
> read live chargers and has no forecast for an Indian station. Fleet, battery,
> and energy-planning screens are simulations. See the [model card](ml/docs/MODEL_CARD.md)
> and [data register](ml/docs/DATASET_REGISTER.md) for scope and provenance.

**Contents:** [The problem](#the-problem) · [What you get](#what-you-get) ·
[Run it](#run-it) · [Research challenges](#research-challenges-and-how-we-handled-them) ·
[Model and results](#model-and-results) · [Architecture](#architecture) ·
[Checks](#checks) · [Documentation](#documentation) ·
[Licence and data](#licence-and-data)

## The problem

Charging operators need a clear view of station demand, charger availability,
and vehicle readiness. Drivers need useful station information without the
operator controls. EVOS puts these workflows in one place while distinguishing
historical research forecasts from simulated operations data.

## What you get

### Operator workspace

| Page | What it does | Data behind it |
|---|---|---|
| Network | Station overview and next-hour demand context | Historical research-data replay |
| Stations and chargers | Maintain station records and mark charger faults | Station register |
| Load forecast | Compare a station's 15–60 minute forecast with observed history | Research model and replayed data |
| Fleet charging | Review fleet readiness, scheduling, and what-if scenarios | Simulation |
| Energy and service | Explore solar, storage, costs, emissions, battery health, and alerts | Simulation |

![Network page](docs/images/network.png)

![Load forecast page](docs/images/forecast.png)

![Stations and chargers page](docs/images/stations.png)

### For drivers

A separate view focused on charge status, expected readiness, and finding a
charger. It includes a directory of 1,872 Indian stations; directory entries
are not evidence of station usage or forecast availability.

![Driver view](docs/images/driver.png)

## Run it

You need **git**, **Node 22 or newer** and **64-bit Python 3.12 or newer**.
Commands are PowerShell; on macOS or Linux use `.venv/bin/python` instead.

Check your Python first. It must print `64`; 32-bit Python cannot install the
scientific packages:

```powershell
python -c "import struct; print(struct.calcsize('P') * 8)"
```

```powershell
git clone https://github.com/sarfarajmulla-data/EVOS.git
```

**Terminal 1: the model service**

```powershell
cd EVOS/ml
```

```powershell
python -m venv .venv
```

```powershell
.\.venv\Scripts\python -m pip install -e ".[dev]"
```

Download the research data the model reads (once; no training):

```powershell
.\.venv\Scripts\python scripts/get_data.py
```

```powershell
.\.venv\Scripts\python scripts/start_api.py
```

**Terminal 2: the web app**

```powershell
cd EVOS/app
```

```powershell
corepack pnpm install
```

```powershell
corepack pnpm dev
```

Open **http://localhost:8443**. The first forecast can take a few seconds while
the data loads. Without the model service the app still opens and says that
forecasts are unavailable. Full steps and fixes for common problems:
[getting started](docs/GETTING_STARTED.md). A tour of each page:
[user guide](docs/USER_GUIDE.md).

## Research challenges and how we handled them

EVOS was shaped by the limits of the available evidence, not by treating every
missing feature as a model research gap. These are the data and evaluation
problems we encountered and the decisions made in response.

| Challenge encountered | How EVOS handled it |
|---|---|
| **Session records can leak future information.** A completed session's total energy and duration are not known while a vehicle is still charging. | An earlier model version used history that could not have been known at forecast time. We withdrew that result and rebuilt the input history as-of each forecast time; the final model uses this causal history. Details are in the [ML guide](docs/ML.md) and [independent evaluation](ml/reports/independent_evaluation_report.md). |
| **The available load data is not metered.** MP-EVData derives interval power from charging sessions. | We use it as a clearly labelled research proxy, not real-time telemetry. The README and model card state the assumption, and we do not describe the reported error as performance on meter data. |
| **No public Indian station-load history was found in the research.** A station directory provides locations, not power readings. | We used the available Shanghai dataset to evaluate the forecasting method, kept the Indian directory separate from the model dataset, and make no Indian forecast or transfer claim. |
| **The source combines different station types and units.** Two MP-EVData stations report swap counts rather than power. | We limited the power-forecast experiment to the eight stations with kW targets and documented the excluded records and source decisions in the [dataset register](ml/docs/DATASET_REGISTER.md). |
| **A strong result against one simple baseline can be misleading.** | We evaluated chronologically against persistence, previous-day, previous-week, and linear-regression baselines. We also report the weighted baseline mix reviewed alongside the final result instead of presenting the forest's score alone. |

### What the evidence does—and does not—show

The final model is trained on eight selected Shanghai stations from January to
October 2024 and evaluated on November–December 2024. The test period was
excluded from model training, but it had been seen during review of earlier
versions; these figures are therefore not a pristine first-look evaluation.
The targets remain session-derived, and transfer to other regions or unseen
stations has not been demonstrated. See the [full model report](ml/docs/FINAL_MODEL_REPORT.md)
for the evaluation history and per-station results.

## Model and results

The research model, `evos-mh-1.2.0`, is a multi-output **Random Forest
regressor**. It uses 672 consecutive 15-minute observations (seven days) to
predict average station power for the next 15, 30, 45, and 60 minutes. The input
history is reconstructed as it would have been known at forecast time; power
for sessions still in progress must be estimated.

Average absolute error (MAE) on November–December 2024, in kW. Lower is better.

| Method | Overall | 15 / 30 / 45 / 60 min |
|---|---:|---|
| **Random Forest** | **79.3** | **67 / 79 / 85 / 87** |
| Same time yesterday | 103.1 | 103 / 103 / 103 / 103 |
| Linear Regression | 103.6 | 81 / 111 / 119 / 104 |
| Same time last week | 105.8 | 106 / 106 / 106 / 106 |
| Persistence (no change) | 173.3 | 110 / 156 / 196 / 230 |

**Interpret the score in context:** a weighted mix of the three simple rules
scored 80.7 kW, effectively level with the forest (79.3 kW; the reported 95%
interval for the difference includes no advantage). The forest's clearest
advantage is at 15 minutes; at 60 minutes the mix did slightly better. Full
methodology, station-level results, and caveats are in the
[final report](ml/docs/FINAL_MODEL_REPORT.md).

## Architecture

```mermaid
flowchart LR
  U[Company or driver<br/>browser] --> APP[React app]
  APP -->|/api| BE[Node backend]
  BE -->|read-only allow-list| ML[FastAPI model service]
  BE --> REG[(Station register<br/>JSON file)]
  ML --> MODEL[(Random Forest<br/>evos-mh-1.2.0)]
  ML --> DATA[(MP-EVData<br/>replayed)]
  ML --> DIR[(Indian station<br/>directory, SQLite)]
```

The browser never talks to the model service directly.
[System design](docs/ARCHITECTURE.md) covers components, request flow and
design decisions.

**Security:** there is **no sign-in**. Keep both programs on your own computer.
Read [SECURITY.md](SECURITY.md) before putting this on any network.

## Technology

- **Web app:** React 19, TypeScript, Vite, Tailwind CSS
- **App backend:** Node.js ESM
- **Forecast service:** Python 3.12+, FastAPI, scikit-learn
- **Model:** multi-output Random Forest with a saved Joblib artifact

## Checks

Run the project checks from the relevant directories. These are also run by
GitHub Actions on pull requests.

In `ml/`:

```powershell
.\.venv\Scripts\python -m ruff check .
.\.venv\Scripts\python -m pytest -q
```

In `app/`:

```powershell
corepack pnpm exec tsc --noEmit -p .
corepack pnpm run build
node --test backend/tests/register.test.mjs
```

## Repository layout

```
EVOS/
  app/        React + TypeScript web app and Node backend
  ml/         Python model service, training code, saved model, reports
  docs/       Project documentation and screenshots
  .github/    Continuous integration
```

## Documentation

| Document | For |
|---|---|
| [Getting started](docs/GETTING_STARTED.md) | Installing and running |
| [User guide](docs/USER_GUIDE.md) | Using the company panel and driver view |
| [System design](docs/ARCHITECTURE.md) | How the parts fit and why |
| [API reference](docs/API.md) | Every endpoint, with examples |
| [Machine learning guide](docs/ML.md) | Data, features, algorithm, evaluation |
| [Security](SECURITY.md) | What is and is not protected |
| [Contributing](CONTRIBUTING.md) | Making changes and running checks |
| [Beginner's guide to the model](ml/docs/BEGINNER_GUIDE.md) | No ML background needed |
| [Model card](ml/docs/MODEL_CARD.md) and [final report](ml/docs/FINAL_MODEL_REPORT.md) | Intended use and full results |
| [Dataset register](ml/docs/DATASET_REGISTER.md) | Every data source considered |
| [Dataset research report](ml/reports/dataset_research_report.md) | Sources investigated and why they were or were not used |
| [Independent evaluation](ml/reports/independent_evaluation_report.md) | Leakage audit, reproducibility checks, and evaluation caveats |

## Licence and data

* **`app/`** is under the [MIT licence](app/LICENSE).
* **`ml/`** declares no software licence.
* **Data is not ours.** MP-EVData and Open Charge Map data are published by
  their owners under CC BY 4.0. The raw datasets are not stored here; the
  scripts download them from the publisher. See the
  [dataset register](ml/docs/DATASET_REGISTER.md) for attribution.
* The saved model file is a Python Joblib file. **Load Joblib files only from
  sources you trust**, because loading one can run code.
