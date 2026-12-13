# EVOS: know the power your charging stations need next

**Electric Vehicles Operations & Sustainability.** A web app for EV charging
station companies, with a separate view for drivers, and a machine learning
model that forecasts each station's power demand for the next hour.

[![CI](https://github.com/sarfarajmulla-data/EVOS/actions/workflows/ci.yml/badge.svg)](https://github.com/sarfarajmulla-data/EVOS/actions/workflows/ci.yml)

![EVOS home page with a forecast from the model](docs/images/home.png)

> **Read this first.** The model is a **research model**. It was trained and
> tested on eight charging stations in Shanghai using 2024 data, and the app
> replays that data. It is **not** reading live chargers, and it has **no
> forecast for any Indian station**. Fleet, battery and energy screens are
> simulations. Details: [research gaps](docs/RESEARCH_GAPS.md).

**Contents:** [The problem](#the-problem) · [What you get](#what-you-get) ·
[Run it](#run-it) · [How the model works](#how-the-model-works) ·
[Results](#results) · [Examples](#examples) · [Architecture](#architecture) ·
[Research gaps](#research-gaps) · [Documentation](#documentation) ·
[Licence and data](#licence-and-data)

## The problem

A company that runs charging stations has to keep track of every station and
charger, and it pays for the power its stations draw. Demand moves quickly: a
taxi hub can double its load in under an hour. EVOS puts the records and a
short-range forecast in one place:

* Which stations do we run, and which chargers are working?
* How much power will each station, and the whole network, need in 15, 30, 45
  and 60 minutes?
* Which vehicle charges where, and will it be ready before it leaves?

## What you get

### For charging companies

| Page | What it does | Data behind it |
|---|---|---|
| Network | Total power needed in the next hour and every station at a glance | Model on replayed research data |
| Stations and chargers | Add, edit and remove stations and chargers; mark faults | Your register (samples until you save) |
| Load forecast | One station: forecast, what actually happened, typical miss | Model, run when you ask |
| Fleet charging | Depot overview by station, fleet, scheduler, what-if scenarios | Simulation |
| Energy and Service | Solar, storage, cost, emissions, battery health, alerts, maintenance | Simulation |

![Network page](docs/images/network.png)

![Load forecast page](docs/images/forecast.png)

![Stations and chargers page](docs/images/stations.png)

### For drivers

A separate, simpler view with only what a driver needs: your charge and when you
will be ready, where to find a charger, and a directory of 1,872 Indian
stations. No company controls appear in it.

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

## How the model works

It predicts a number (kW) from a time series, using **Random Forest
regression**.

1. **Look back seven days:** 672 readings, one every 15 minutes.
2. **Turn them into 14 clues:** power now, 15 minutes and 1 hour ago; the coming
   hour as it looked yesterday and last week; recent averages; time of day and
   day of week.
3. **Ask 100 decision trees** how much the power will change in each of the next
   four quarter hours, and average their answers.

The history is built **as it would have been known at that moment**. A car still
plugged in has no end time yet, so its power is estimated; no information from
the future is used. Full explanation, formulas and the comparison models:
[machine learning guide](docs/ML.md).

## Results

Average miss in kW on November and December 2024, months the model never trained
on. Lower is better.

| Method | Overall | 15 / 30 / 45 / 60 min |
|---|---|---|
| **Random Forest (ours)** | **79.3** | 67 / 79 / 85 / 87 |
| Same time yesterday | 103.1 | 103 / 103 / 103 / 103 |
| Linear Regression | 103.6 | 81 / 111 / 119 / 104 |
| Same time last week | 105.8 | 106 / 106 / 106 / 106 |
| No change from now | 173.3 | 110 / 156 / 196 / 230 |

**Be fair when quoting this.** A weighted mix of the three simple rules, tried in
review, scored 80.7 kW. That is a tie. The forest is clearly ahead mainly at 15
minutes.

## Examples

Real responses from the service, station A2 (a taxi charging hub). Full request
and response formats: [API reference](docs/API.md).

```powershell
curl.exe "http://127.0.0.1:8000/v1/infer/mpev:A2?at=2024-11-20T09:00"
```

**A close one** (20 November, 09:00, drawing 403 kW):

| | +15 min | +30 min | +45 min | +60 min |
|---|---|---|---|---|
| Forecast (kW) | 311 | 266 | 241 | 234 |
| Actual (kW) | 307 | 230 | 227 | 243 |

**A bad miss** (18 December, 08:00, all eight stations, drawing 866 kW). The
morning rush arrived harder than the model expected:

| | +15 min | +30 min | +45 min | +60 min |
|---|---|---|---|---|
| Forecast (kW) | 774 | 765 | 768 | 789 |
| Actual (kW) | 922 | 1092 | 1155 | 1054 |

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

## Research gaps

| Gap | What it means |
|---|---|
| No public 15-minute load data from Indian stations | No forecast for India, and no way to test one |
| Power is calculated from charging sessions, not metered | Accuracy figures carry that assumption |
| No live telemetry (OCPP or meters) | The app replays 2024 instead of running live |
| Eight stations, one city, one year | Transfer to other places is unproven; small residential stations do worse |
| No prediction ranges, holidays or weather | Sudden peaks are missed, as in the example above |
| No link between data-provider station IDs and directory IDs | A history cannot be attached to a real Indian station |

Each gap, what it blocks and what data would close it:
[research gaps](docs/RESEARCH_GAPS.md).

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
| [Research gaps](docs/RESEARCH_GAPS.md) | What is missing and what would fix it |
| [Security](SECURITY.md) | What is and is not protected |
| [Contributing](CONTRIBUTING.md) | Making changes and running checks |
| [Beginner's guide to the model](ml/docs/BEGINNER_GUIDE.md) | No ML background needed |
| [Model card](ml/docs/MODEL_CARD.md) and [final report](ml/docs/FINAL_MODEL_REPORT.md) | Intended use and full results |
| [Dataset register](ml/docs/DATASET_REGISTER.md) | Every data source considered |

## Licence and data

* **`app/`** is under the [MIT licence](app/LICENSE).
* **`ml/`** declares no software licence.
* **Data is not ours.** MP-EVData and Open Charge Map data are published by
  their owners under CC BY 4.0. The raw datasets are not stored here; the
  scripts download them from the publisher. See the
  [dataset register](ml/docs/DATASET_REGISTER.md) for attribution.
* The saved model file is a Python Joblib file. **Load Joblib files only from
  sources you trust**, because loading one can run code.
