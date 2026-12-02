# Deployment

This document covers deploying the VetLink-Hub backend (`server/`) to a
production-like environment, plus connecting a Vercel-hosted frontend.

## Quick start: Vercel frontend + Render backend

Vercel only hosts the static React build. The Express + Socket.IO API must
run on a host with long-lived Node processes (Render, Railway, Fly.io).
Without it, the login page shows "The requested resource could not be
found" because `/api/v1/auth/login` 404s on the Vercel domain.

1. **MongoDB Atlas**: create a production database user, and under
   Network Access allow `0.0.0.0/0` (Render has no fixed outbound IP on
   the free plan). Use a database name that is not `vetlink_hub_development`.
2. **Render**: New -> Blueprint -> pick this repo (`render.yaml`). Fill in:
   - `MONGODB_URI`
   - `CLIENT_URL` = your Vercel production URL, e.g. `https://vet-link-hub.vercel.app`
   - `CORS_ADDITIONAL_ORIGINS` = `https://vet-link-*-<team>.vercel.app` (preview deploys)
   - `CLOUDINARY_*`, and optionally `GEMINI_API_KEY`
   Then open `https://<service>.onrender.com/api/v1/health` and expect `"status":"ok"`.
3. **Vercel** -> Project -> Settings -> Environment Variables (Production and Preview):
   - `VITE_API_BASE_URL` = `https://<service>.onrender.com/api/v1`
   - `VITE_SOCKET_URL` = `https://<service>.onrender.com`
   `VITE_*` values are baked in at build time, so **redeploy** afterwards.
4. Create the first admin against the production DB:
   `MONGODB_URI=... ADMIN_EMAIL=... ADMIN_PASSWORD=... npm run create-admin`.

Render's free plan sleeps after inactivity, so the first request can take
about 50 seconds.

## Prerequisites

- A MongoDB Atlas cluster (or self-managed replica set — the backend uses
  multi-document transactions, so a single standalone `mongod` instance is
  **not** sufficient in production either).
- Node.js LTS (see `server/Dockerfile` for the exact pinned version).
- Real values for every required environment variable — see
  `docs/ENVIRONMENT.md`. Generate fresh `JWT_ACCESS_SECRET` and
  `JWT_REFRESH_SECRET` values for production; never reuse development
  secrets.

## Pre-deployment checklist

1. `npm run verify` (in `server/`) passes: lint, full test suite, and
   `npm audit --audit-level=high`.
2. `npm run verify-db-indexes` confirms every model's expected indexes
   exist (see `docs/DATABASE_INDEXES.md`) — this script only ever
   **creates missing** indexes; it never drops existing production
   indexes.
3. A fresh Atlas backup exists (or `mongodump` snapshot for self-managed
   clusters) — see `docs/BACKUP_AND_RESTORE.md`.
4. Production environment variables are set in your hosting platform's
   secret manager, not committed to any file.
5. `CLIENT_URL` and `CORS_ADDITIONAL_ORIGINS` point at the real production
   frontend origin(s) — not `localhost`.

## Running with Docker

```bash
# from server/
docker build -t vetlink-hub-backend .
docker run -p 5000:5000 --env-file .env vetlink-hub-backend
```

The image:
- Uses the official Node LTS Alpine base image.
- Runs as a non-root user.
- Installs dependencies with `npm ci` (deterministic, lockfile-driven).
- Never copies `.env` into the image — all configuration comes from
  environment variables injected at container-run time.
- Declares a `HEALTHCHECK` against `GET /api/v1/health`.

For local integration testing of the containerized app against a real
MongoDB replica set, see `server/docker-compose.test.yml`.

## Running without Docker

```bash
cd server
npm ci
npm run start
```

`server.js` validates the environment and connects to MongoDB before
binding the HTTP port — if either step fails, the process logs the error
and exits non-zero rather than serving traffic in a broken state.

## Health and readiness

- `GET /api/v1/health` — confirms the process is running. Does not touch
  the database. Use this for a basic liveness probe.
- `GET /api/v1/readiness` — confirms the MongoDB connection is
  established. Returns `503` if not ready. Use this for a readiness probe
  before routing traffic to a new instance. Neither endpoint exposes the
  database URL, credentials, secrets, or any internal filesystem path.

## Graceful shutdown

The server handles `SIGTERM` and `SIGINT` by: stopping acceptance of new
connections, waiting for the HTTP server to close in-flight requests,
disconnecting Mongoose, and exiting with code `0`. `uncaughtException` and
`unhandledRejection` trigger the same shutdown path but exit with code `1`.
A 10-second forced-exit timer guards against a hang during shutdown. The
shutdown function is idempotent — a second signal during an in-progress
shutdown is a no-op, not a duplicate teardown. Ensure your process
manager/orchestrator (systemd, Docker, Kubernetes) sends `SIGTERM` and
waits at least a few seconds before `SIGKILL`.

## CI

`.github/workflows/backend-ci.yml` runs on every push/PR: checkout, Node
setup, `npm ci`, lint, the full test suite with coverage, `npm audit`, an
OpenAPI spec validation, and a check that no `.env` file is committed. CI
uses generated test-only secrets — it never requires or uses production
credentials.

## Post-deployment verification

- Hit `/api/v1/health` and `/api/v1/readiness` on the deployed instance.
- Confirm `X-Request-ID` is present on responses.
- Confirm CORS rejects an arbitrary origin and accepts the real frontend
  origin.
- Confirm no stack traces appear in error responses.
- Tail production logs briefly and confirm no secret values appear.
