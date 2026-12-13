# System design

## Parts

| Part | Folder | Technology | Job |
|---|---|---|---|
| Web app | `app/src` | React 19, TypeScript, Tailwind 4, Vite | Public site, company panel, driver view |
| Backend | `app/backend` | Node, standard `http` module | Station register, proxy to the model, calculations |
| Model service | `ml/src/evos_ml` | Python, FastAPI, scikit-learn | Forecasts, station directory, evaluation |
| Saved model | `ml/artifacts/final` | Joblib + `evaluation.json` | The trained forest and its test results |

```mermaid
flowchart TB
  subgraph Browser
    SITE[Public site]
    CO[Company panel]
    DR[Driver view]
  end
  subgraph Node backend
    PROXY[/api/v1/ml/*<br/>GET only, allow-list/]
    REGAPI[/api/v1/register/]
    ENGINE[/scheduler, energy, scenarios/]
  end
  subgraph Python service
    INFER[/v1/infer, /v1/infer-network/]
    STN[/v1/stations, /v1/coverage/]
    EVAL[/v1/evaluation/]
  end
  SITE --> PROXY
  CO --> PROXY
  CO --> REGAPI
  DR --> PROXY
  DR --> REGAPI
  PROXY --> INFER
  PROXY --> STN
  PROXY --> EVAL
  REGAPI --> FILE[(register.json)]
  INFER --> M[(model)]
  INFER --> D[(research data)]
  STN --> DB[(SQLite registry)]
```

The company panel's fleet and energy screens calculate in the browser
(`app/src/lib/sim.ts`). The backend also exposes a separate calculation engine
(`app/backend/core`) over `/api/v1`.

## A forecast, step by step

```mermaid
sequenceDiagram
  participant B as Browser
  participant N as Node backend
  participant P as Model service
  participant M as Random Forest
  B->>N: GET /api/v1/ml/infer/mpev:A2?at=2024-11-20T09:00
  N->>N: path is on the allow-list
  N->>P: GET /v1/infer/mpev:A2 (15 s timeout)
  P->>P: accept only Nov-Dec 2024
  P->>P: rebuild the last 7 days as known at that time
  P->>M: 14 features x 4 steps
  M-->>P: change in load per step
  P-->>N: current, history, 4 forecasts, actuals
  N-->>B: same JSON
```

## Design decisions

| Decision | Reason |
|---|---|
| The browser never calls the model service | One place to restrict what is reachable and keep the address private |
| Allow-list of read-only routes | Training, prediction upload and unknown paths cannot be reached from the web |
| Inference on request, not stored answers | The page shows the model actually running |
| History "as known at that time" | Using a session's true end time would leak the future into the input |
| Only test months accepted for replay | The model is never shown off on data it learned from |
| A JSON file for the register | Small single-operator record; writes are serialised and atomic. Move to a database when there is more than one operator |
| Separate driver and company views | Drivers should not see operator controls. This is a layout separation, **not** access control |
| Stations without data get no forecast | A missing value is better than an invented one; network totals report coverage |

## The model side

[`ml/docs/ARCHITECTURE.md`](../ml/docs/ARCHITECTURE.md) describes the data
pipeline and modules.

## Deployment

The app has a Vercel configuration (`app/vercel.json`). The model service is a
separate Python program and is **not** covered by it; without
`EVOS_ML_URL` pointing to a running service, a deployed site shows no forecasts.
The register file also needs a persistent disk, which serverless hosting does not
provide. Do not deploy publicly before adding sign-in: see
[SECURITY.md](../SECURITY.md).
