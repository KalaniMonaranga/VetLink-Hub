# Security

This document describes the security controls implemented in the
VetLink-Hub backend (`server/`), how to report a vulnerability, and the
threat-model boundaries the design assumes.

## Reporting a vulnerability

If you discover a security issue, please report it privately rather than
opening a public GitHub issue. Include reproduction steps, affected
endpoint(s), and impact. Do not include real user data or production
credentials in a report.

## Authentication

- Passwords are hashed with **bcrypt** (10 salt rounds) and are never
  returned in any API response (`select: false` on the schema field, and
  the login/register serializers never include it).
- Refresh tokens are stored **hashed**, using **SHA-256 with a
  constant-time comparison** (`crypto.timingSafeEqual`), not bcrypt.
  bcrypt was deliberately avoided for this purpose: it silently truncates
  input at 72 bytes, and JWTs issued to the same user share a common
  byte-prefix (identical header + early payload claims), which meant
  `bcrypt.compare()` could return `true` for two genuinely different
  refresh tokens. SHA-256 hashes the full token with no truncation.
- Access tokens are short-lived (`JWT_ACCESS_EXPIRES_IN`, default 15
  minutes). Refresh tokens are longer-lived (`JWT_REFRESH_EXPIRES_IN`,
  default 7 days) but are rotated on every use — the previous refresh
  token is invalidated the moment a new one is issued, and replaying an
  already-rotated token is rejected.
- JWTs are signed and verified with an **explicit algorithm allow-list**
  (`HS256` only, both on `jwt.sign` and `jwt.verify`) to prevent
  algorithm-confusion attacks (e.g. an attacker forging an `alg: none`
  token or attempting an RS256/HS256 key-confusion attack).
- JWT payloads carry only the minimum needed claims: `sub` (user ID) and
  `role`. Refresh tokens additionally carry a unique `jti` so that two
  tokens issued within the same second remain distinguishable.
- On every authenticated request, `authMiddleware` re-checks the user's
  **live** account status in the database — not just the JWT's signature
  and expiry. This closes a real gap: without it, a user suspended by an
  admin would keep full API access for the remaining lifetime of their
  still-valid access token. `SUSPENDED` and `REJECTED` accounts are
  rejected with 403; `PENDING` accounts are allowed through, since
  veterinarians/providers must be able to complete their profile before
  approval.
- Logging out invalidates the stored refresh token hash, so a stolen
  refresh token cannot be used after logout even though the access token
  it was paired with may still have minutes left on its own expiry.
- Deleted users' tokens are rejected (the `findById` lookup in
  `authMiddleware` returns nothing, which is treated the same as an
  invalid token).
- There is no public admin-registration endpoint. Admin accounts are
  created out-of-band via `scripts/createAdmin.js`.
- Login failures return a single generic message
  ("Invalid email or password") regardless of whether the email exists or
  the password was wrong, to avoid leaking account existence via response
  differences.

## Authorization

- Every protected route is gated by `authMiddleware` (authentication) and,
  where applicable, `authorizeRoles(...)` (role-based access control) —
  see `server/src/middleware/roleMiddleware.js`.
- Ownership boundaries (a user acting on another user's resource) are
  enforced at the service layer. Where the existing codebase pattern
  already does this, a cross-owner lookup returns **404**, not 403, so
  that resource existence isn't leaked to a party with no relationship to
  it (see `pets.test.js`'s cross-owner test for a worked example).
- A small set of read-only routes are deliberately public (no
  `authMiddleware`), for browsing without an account: marketplace service
  listings (`GET /marketplace/services` and related provider/review GETs),
  public clinic directory search (`GET /clinics/nearby`, `GET
  /clinics/:clinicId`, `GET /clinics/:clinicId/availability`), and public
  adoption listings (`GET /adoptions`, `GET /adoptions/:adoptionListingId`).
  Every write operation on these same resources still requires
  authentication and the correct role. If this list of public routes ever
  needs to change, treat it as a deliberate decision, not an incidental
  side effect of adding a new route under one of these prefixes.

## Input handling

- **NoSQL injection**: `server/src/middleware/sanitizeRequestMiddleware.js`
  recursively inspects `req.body`, `req.query`, and `req.params` for
  `$`-prefixed keys or dotted keys (MongoDB operator syntax) and rejects
  the request with 400 before it reaches any database query. This is a
  custom, dependency-free check — it does not rely solely on a third-party
  sanitizer package.
- **Body size limits**: JSON and URL-encoded bodies are capped at 1MB
  (`express.json({ limit: '1mb' })`); oversized bodies are rejected with
  413 before parsing.
- **CSV injection**: report exports escape any cell value beginning with
  `=`, `+`, `-`, or `@` (spreadsheet formula trigger characters) by
  prefixing a `'`, and quote any value containing a comma, quote, or
  newline — see `server/src/shared/helpers/convertReportToCsv.js`.
- Non-JSON request bodies never crash a validator: any content-type Express
  doesn't parse into `req.body` is normalized to `{}` before validation
  runs, so a validator sees "no fields provided" (a clean 400) rather than
  throwing on `undefined`.

## Transport and headers

- **Helmet** is applied with an API-appropriate policy: `default-src:
  'none'` and `frame-ancestors: 'none'` (this backend serves JSON only, no
  HTML), `crossOriginResourcePolicy: same-site`, `referrerPolicy:
  no-referrer`, `frameguard: deny`, `noSniff: true`, and HSTS enabled only
  in production.
- **CORS** uses an environment-based allow-list (`CLIENT_URL` plus optional
  `CORS_ADDITIONAL_ORIGINS`), never a wildcard `origin: "*"` combined with
  `credentials: true`. Requests with no `Origin` header (server-to-server,
  curl, health checks) are allowed through, since there is no browser
  context to spoof. Rejected origins receive a clean 403 with no stack
  trace.
- Every response carries an `X-Request-ID` header — either echoed back
  from a valid client-supplied value or generated fresh
  (`crypto.randomUUID()`) — to support request tracing across logs.

## Rate limiting

Nine categorized rate limiters guard sensitive endpoint groups (general
API, login, registration, token refresh, password operations, report
generation, emergency request submission, marketplace booking, adoption
applications). Each is configurable via environment variables (see
`docs/ENVIRONMENT.md`), returns a standardized `429` body with a
`Retry-After` header, and is fully bypassed when `NODE_ENV=test` so
automated tests remain deterministic.

## Logging

`server/src/config/logger.js` produces structured JSON log lines
(`timestamp`, `level`, `message`, plus request metadata) and recursively
redacts any key matching a sensitive-field pattern before writing —
covering passwords, password hashes, refresh/access tokens, the
`Authorization` header, cookies, API keys/secrets, the MongoDB URI, JWT
signing secrets, clinical notes, prescription dose text/instructions, and
similar fields. Redaction is applied regardless of nesting depth (up to a
bounded depth, after which values are truncated rather than logged in
full). Logging is silenced during automated tests (`NODE_ENV=test`) so
test output stays readable.

## Error responses

- Every error response follows the same shape:
  `{ success: false, message: string, details: ... | null }`.
- Stack traces are **only** ever included when `NODE_ENV !== 'production'`
  **and** the error is a genuine unexpected 5xx — validation errors,
  auth failures, and other expected 4xx responses never include a stack
  trace in any environment.
- Raw Mongoose errors (`ValidationError`, `CastError`, duplicate-key
  `11000`) are converted to the standard `ApiError` shape before reaching
  the client — internal Mongoose/MongoDB error internals are never
  exposed directly.

## Known limitations / accepted risk

- Several models (including `User`) generate sequential business IDs
  (e.g. `USR-000123`) via a `findOne().sort({createdAt: -1})` query inside
  a pre-save hook rather than an atomic counter. Under genuinely
  concurrent creates this can produce a duplicate-key error on the
  losing write (caught and surfaced as a `409`), rather than silent data
  corruption — but it is not a true atomic sequence. This is a pre-existing
  pattern used consistently across ~11 modules; changing it is a larger
  refactor tracked separately, not part of this hardening pass.
- Cloudinary media upload and outbound email/push notifications are not
  yet implemented; their environment variables exist but are unused
  placeholders.
