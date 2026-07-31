# Environment Configuration

This document describes every environment variable the VetLink-Hub backend
(`server/`) reads, which are required, and how validation behaves in each
`NODE_ENV`. No real credentials appear anywhere in this document — every
example is a placeholder.

## How validation works

On startup, `server/src/config/validateEnvironment.js` checks the process
environment before the server accepts any connections. If validation fails,
the process logs the list of problems and exits with a non-zero code — it
never starts up in a partially-configured state. Secret **values** are never
printed, only variable **names**.

Validation has two tiers:

1. **Always required**, in every environment: `NODE_ENV`, `PORT`,
   `MONGODB_URI`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `CLIENT_URL`,
   and a JWT expiry pair (`JWT_ACCESS_EXPIRES_IN`/`JWT_REFRESH_EXPIRES_IN`,
   with legacy `JWT_ACCESS_EXPIRES`/`JWT_REFRESH_EXPIRES` names still
   accepted as a fallback).
2. **Production-only** rules, enforced when `NODE_ENV=production`:
   - `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` must each be at least 32
     characters.
   - `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` must not be identical.
   - `MONGODB_URI` must not point at a development/local database (rejects
     URIs containing `vetlink_hub_development`, `localhost`, or
     `127.0.0.1`).
   - `CLIENT_URL` must not be a `localhost`/`127.0.0.1`/`::1` origin.

## Variable reference

| Variable | Required | Default | Notes |
|---|---|---|---|
| `NODE_ENV` | Yes | `development` | One of `development`, `test`, `production`. Controls logging verbosity, rate-limit skipping, CORS strictness, and stack-trace exposure. |
| `PORT` | Yes | `5000` | Port the HTTP server listens on. |
| `MONGODB_URI` | Yes | — | Full MongoDB connection string. In `test`, this is set programmatically by the test bootstrap to an in-memory replica set — never point it at Atlas or any shared database while running tests. |
| `JWT_ACCESS_SECRET` | Yes | — | HMAC secret for signing/verifying access tokens. ≥32 chars in production. |
| `JWT_REFRESH_SECRET` | Yes | — | HMAC secret for signing/verifying refresh tokens. Must differ from `JWT_ACCESS_SECRET` in production. |
| `JWT_ACCESS_EXPIRES_IN` | Yes (or legacy `JWT_ACCESS_EXPIRES`) | `15m` | Access token lifetime, in [ms/vercel `zeit-ms`](https://github.com/vercel/ms) format. |
| `JWT_REFRESH_EXPIRES_IN` | Yes (or legacy `JWT_REFRESH_EXPIRES`) | `7d` | Refresh token lifetime. |
| `CLIENT_URL` | Yes | `http://localhost:5173` | The primary allowed CORS origin. Must not be `localhost` in production. |
| `CORS_ADDITIONAL_ORIGINS` | No | *(empty)* | Comma-separated list of extra allowed CORS origins, e.g. a staging frontend. |
| `CLOUDINARY_CLOUD_NAME` / `CLOUDINARY_API_KEY` / `CLOUDINARY_API_SECRET` | No | *(empty)* | Reserved for future media upload support. Not currently used by any implemented route. |
| `EMAIL_HOST` / `EMAIL_PORT` / `EMAIL_USER` / `EMAIL_PASSWORD` | No | *(empty)* | Reserved for future email notification support. Not currently used. |
| `ADMIN_FIRST_NAME` / `ADMIN_LAST_NAME` / `ADMIN_EMAIL` / `ADMIN_PASSWORD` | Used by `scripts/createAdmin.js` | — | One-time bootstrap admin account creation. Not read by the server process itself. |
| `RATE_LIMIT_API_WINDOW_MS` / `RATE_LIMIT_API_MAX` | No | 15 min / 300 | General API rate limit. |
| `RATE_LIMIT_LOGIN_WINDOW_MS` / `RATE_LIMIT_LOGIN_MAX` | No | 15 min / 20 | Login attempts. |
| `RATE_LIMIT_REGISTRATION_WINDOW_MS` / `RATE_LIMIT_REGISTRATION_MAX` | No | 60 min / 10 | Registration attempts. |
| `RATE_LIMIT_REFRESH_WINDOW_MS` / `RATE_LIMIT_REFRESH_MAX` | No | 15 min / 30 | Token refresh attempts. |
| `RATE_LIMIT_PASSWORD_WINDOW_MS` / `RATE_LIMIT_PASSWORD_MAX` | No | 60 min / 5 | Password-related operations. |
| `RATE_LIMIT_REPORT_WINDOW_MS` / `RATE_LIMIT_REPORT_MAX` | No | 15 min / 10 | System report generation. |
| `RATE_LIMIT_EMERGENCY_WINDOW_MS` / `RATE_LIMIT_EMERGENCY_MAX` | No | 15 min / 20 | Emergency request submission. |
| `RATE_LIMIT_BOOKING_WINDOW_MS` / `RATE_LIMIT_BOOKING_MAX` | No | 15 min / 30 | Marketplace service booking. |
| `RATE_LIMIT_ADOPTION_WINDOW_MS` / `RATE_LIMIT_ADOPTION_MAX` | No | 60 min / 15 | Adoption application submission. |

All rate limiters are fully bypassed (`skip: true`) whenever
`NODE_ENV=test`, so automated tests never fail due to hitting a limit.

## Per-environment files

- **`server/.env.example`** — template for local development. Copy to
  `server/.env` and fill in real (non-production) values. Never commit
  `.env`.
- **`server/.env.test.example`** — template for running the automated test
  suite. Copy to `server/.env.test` if you want persisted overrides, though
  the test bootstrap (`tests/setup/testApp.js`) already fills in safe
  defaults for every value automatically, and `MONGODB_URI` is always
  overwritten with the in-memory replica set's dynamic URI regardless of
  what's in this file.
- **Production** — set real environment variables through your hosting
  platform's secret management (e.g. Render/Railway/Fly/ECS task
  definitions). Do not create a `.env` file on a production host; prefer
  injected environment variables so secrets never touch disk.

## Rules this project follows

- `.env`, `.env.*` (except `.env.example` and `.env.test.example`) are
  git-ignored — see the root `.gitignore`.
- No file in this repository contains a real secret, password, or
  connection string. Every example uses obvious placeholder text.
- The server refuses to start if required variables are missing —
  see `server/src/config/validateEnvironment.js`.
- Logs never print secret values — see `docs/SECURITY.md`.
