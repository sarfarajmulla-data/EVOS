# Security

EVOS is a research prototype for **one person on their own computer**.

## Reporting a problem

Open a private report through the repository's **Security** tab. If that is not
available, contact the repository owner privately. Do not put secrets or exploit
details in a public issue.

## What is in place

* The browser reaches the model service only through a read-only allow-list.
* The model service binds to `127.0.0.1`.
* Station edits are validated on the server and written atomically.
* Edits sent by a web page from another origin are rejected.
* No keys are stored in the repository. `.env` files are ignored by git.

## What is not protected

| Risk | Detail |
|---|---|
| **No authentication** | Anyone who can reach the app can read and change the station register |
| **Development server on the network** | It listens on all interfaces by default. Set `FIGMA_DEV_SERVER_HOST=127.0.0.1` to keep it local |
| The origin check is not a login | A script or command-line tool sends no origin and is accepted |
| No rate limits, audit log or encryption at rest | |
| The driver and company views | Separated in the interface only |

## Before any public deployment

Add sign-in and roles, restrict allowed origins, use HTTPS, add rate limits, move
the register to a database, and keep the model service on a private network.

## Secrets

* Never commit `.env` or put a secret in a `VITE_*` variable (those reach the browser).
* If a key is ever exposed, revoke it and create a new one. Do not reuse it.

## The model file

`ml/artifacts/final/evos_forecaster.joblib` is a Joblib (pickle) file. Loading
such a file can run code, so load only the copy from a source you trust.
Its SHA-256 is recorded in `ml/artifacts/final/evaluation.json`.
