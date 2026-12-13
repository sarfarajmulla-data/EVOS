# Contributing

1. Create a branch from `main`.
2. Make one focused change.
3. Run the checks below.
4. Open a pull request saying what changed and how you checked it.

## Checks

In `ml`:

```powershell
.\.venv\Scripts\python -m ruff check .
```

```powershell
.\.venv\Scripts\python -m pytest -q
```

In `app`:

```powershell
corepack pnpm exec tsc --noEmit -p .
```

```powershell
corepack pnpm run build
```

```powershell
node --test backend/tests/register.test.mjs
```

GitHub runs all of these on every pull request.

## Rules

* Never commit secrets, `.env` files or raw datasets.
* Keep publisher attribution; respect each data licence.
* Never show an invented value as a measurement. Label simulated data.
* Report model results on the time-based test split, next to the simple rules.
* Do not retrain over `ml/artifacts/final` without saying so in the pull request.
