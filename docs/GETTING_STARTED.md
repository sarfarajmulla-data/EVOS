# Getting started

## What you need

| Tool | Version | Why |
|---|---|---|
| git | any recent | clone the repository |
| Node.js | 22 or newer | web app and backend (`corepack` provides pnpm) |
| Python | 3.12 or newer, **64-bit** | model service; the saved model needs scikit-learn 1.10 |
| Internet | once | install packages and download the research data |

## 1. Model service

From the `ml` folder:

```powershell
python -m venv .venv
```

```powershell
.\.venv\Scripts\python -m pip install -e ".[dev]"
```

```powershell
.\.venv\Scripts\python scripts/get_data.py
```

```powershell
.\.venv\Scripts\python scripts/start_api.py
```

It listens on `http://127.0.0.1:8000`; interactive API pages are at `/docs`.

### Optional: the Indian station directory

Needed for the driver view's "India stations" tab.

```powershell
git clone --depth 1 --filter=blob:none --sparse https://github.com/openchargemap/ocm-export.git data/raw/open_charge_map/ocm-export
```

```powershell
git -C data/raw/open_charge_map/ocm-export sparse-checkout set data/IN
```

```powershell
.\.venv\Scripts\python scripts/sync_stations.py
```

An Open Charge Map API key is not needed for this route. If you use one, copy
`.env.example` to `.env` and put it there. Never commit `.env`.

## 2. Web app

From the `app` folder:

```powershell
corepack pnpm install
```

```powershell
corepack pnpm dev
```

Open `http://localhost:8443`. The backend runs inside the same process under
`/api`.

By default the development server listens on all network interfaces. To keep it
on your computer only, set this first:

```powershell
$env:FIGMA_DEV_SERVER_HOST = "127.0.0.1"
```

### Settings

Set these as environment variables before starting. The defaults work locally.

| Variable | Default | Meaning |
|---|---|---|
| `EVOS_ML_URL` | `http://127.0.0.1:8000` | where the model service is |
| `PORT` | `8443` | web app port |
| `EVOS_REGISTER_PATH` | `backend/data/register.json` | where your stations are saved |

Keys for optional external sources are listed in `app/backend/.env.example`.

## 3. Check it works

```powershell
curl.exe "http://localhost:8443/api/v1/ml/infer/mpev:A2?at=2024-11-20T09:00"
```

You should get four predictions with `model_version` `evos-mh-1.2.0`.

## Common problems

| What you see | Cause and fix |
|---|---|
| Install fails with `Unknown compiler(s)` or builds `.tar.gz` files | Your Python is 32-bit. Install 64-bit Python and create `.venv` with it (`py -0p` lists what you have) |
| "The forecasting service is off" | Start `scripts/start_api.py` in `ml` |
| "The research data is not downloaded" | Run `scripts/get_data.py` in `ml` |
| Station cards say "loading" for a while | First use after start; wait a few seconds |
| The model file fails to load | Python older than 3.12, or a different scikit-learn line |
| `pnpm` is not recognised | Use `corepack pnpm ...` as written |
| Port already in use | Stop the other program, or set `PORT` |
| The India stations tab is empty | Sync the directory (optional step above) |

## Retraining

This is not needed to run EVOS. To repeat the training and evaluation into a new
folder, leaving the saved model untouched (from `ml`, about 10 minutes):

```powershell
.\.venv\Scripts\python scripts/train_final.py --output-dir artifacts/audit_runs/repeat
```

See [reproducibility](../ml/docs/REPRODUCIBILITY.md).
