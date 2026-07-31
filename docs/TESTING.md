# Testing

This document describes how the VetLink-Hub backend (`server/`) is tested:
how to run the suite, how the test database works, and the conventions to
follow when adding new tests.

## Running tests

```bash
cd server
npm test              # single run
npm run test:watch    # watch mode
npm run test:coverage # single run with coverage report
```

All test commands force `NODE_ENV=test` via `cross-env`, regardless of
what's in your shell environment.

## How the test database works

Tests run against a **real MongoDB replica set**, not a mocked database and
not a standalone in-memory instance. This is deliberate: the backend relies
on multi-document transactions in several services (appointments, reviews,
adoption applications, service bookings, emergency requests, clinics,
prescriptions, admin verifications), and a standalone MongoDB instance
cannot start a session/transaction at all.

- `mongodb-memory-server`'s `MongoMemoryReplSet` (a single-node replica
  set) is started once per test run, in Vitest's `globalSetup`
  (`tests/setup/globalSetup.js`), and torn down once at the end.
- The dynamically-assigned connection URI is written to a temp file and
  read back by each test file's `beforeAll` — `globalSetup` runs in a
  separate process from test workers, so environment-variable mutations
  made there do not propagate; passing the URI through a file avoids that.
- Every test file connects to the same in-memory replica set. Vitest's
  `fileParallelism` is disabled (`fileParallelism: false` in
  `vitest.config.js`) so all test files run in a single persistent worker
  process. **This is required, not optional**: with file parallelism on,
  Vitest cycles test files across multiple forked processes even with
  `singleFork`/`isolate` set, and each process opened its own Mongoose
  connection and re-ran background index builds against the shared
  replica set — this produced intermittent, non-deterministic
  `findById()` returning `null` for a document that had just been created
  moments earlier in a different process. If you ever see a test
  intermittently fail with an unexplained 401/404 for a resource that was
  just created, check this setting first before assuming a logic bug.
- `afterEach` clears every collection (`deleteMany({})`) so tests don't
  leak state into each other, without paying the cost of restarting
  MongoDB or reconnecting Mongoose between tests.
- The test database code refuses to run outside `NODE_ENV=test`
  (`assertTestEnv` guards in `tests/setup/testDatabase.js`) and refuses to
  connect to anything that looks like Atlas (`mongodb.net`/`mongodb+srv`
  pattern match) — this is a deliberate safety net against accidentally
  pointing automated tests at a real database.

**Never** point `MONGODB_URI` at Atlas or any shared database while
running tests — `afterEach` deletes all data in every collection after
every single test.

## Test structure

- `tests/setup/` — bootstrap: database lifecycle, test app construction,
  Vitest global/per-file setup. Do not add test cases here.
- `tests/helpers/` — reusable helpers:
  - `requestHelper.js` — cached Supertest agent against the real Express
    app, `authHeader(token)`.
  - `factoryHelper.js` — deterministic-but-unique payload builders (a
    module-level counter guarantees unique emails/IDs across a run without
    needing random data). **Use factories instead of copy-pasting setup
    blocks** — if you find yourself repeating the same multi-line object
    literal across tests, add a builder here instead.
  - `authTestHelper.js` — registers/logs in users of every role, including
    full onboarding chains for approved veterinarians and providers
    (register → complete profile → submit → admin-approve).
  - `databaseTestHelper.js` — direct MongoDB access for assertions/setup
    that bypass the API (e.g. forcing a document into a specific state to
    test a blocked transition). Note: raw driver queries do not auto-cast
    string `_id` values to `ObjectId` the way Mongoose does — use the
    provided helpers (`countDocuments`, `findOneRaw`, `updateOneRaw`),
    which handle that casting for you.
- `tests/integration/` — one file per module, full-stack integration tests
  against the real Express app and real (in-memory) database. No mocking
  of business logic or the database layer.

## What each integration test file should cover

Where applicable to that module: success paths, validation errors (400),
missing authentication (401), wrong-role access (403), cross-account
ownership boundaries, duplicate/unique-index conflicts (409), invalid
state transitions, soft-delete behavior, 404s for missing resources, and
the standard response envelope shape
(`{success, message, data}` / `{success, message, details}`).

Not every category applies to every module — don't force a category that
doesn't fit (e.g. a module with no unique fields has no duplicate-key
test).

## Coverage

Coverage thresholds (`vitest.config.js`, `@vitest/coverage-v8` provider):

| Metric | Threshold |
|---|---|
| Statements | 75% |
| Branches | 65% |
| Functions | 75% |
| Lines | 75% |

Coverage is focused on services, validators, authorization logic, state
transitions, transaction logic, and security middleware — the places
where a real bug would matter. Models, route-wiring files, and config are
excluded from the coverage target (`vitest.config.js`'s `coverage.exclude`)
since they contain little branching logic of their own. Don't write a
test purely to move a coverage number — a test should assert a real
behavior.

## Debugging a flaky test

1. Run the suspect file alone first (`npx vitest run tests/integration/X.test.js`
   with `NODE_ENV=test`) — if it passes alone but fails alongside other
   files, it's very likely a shared-state issue, not a logic bug in that
   file.
2. Check whether the failure is timing-sensitive (same test fails on some
   runs, different tests fail on others) — that pattern points at a race
   condition, not a deterministic assertion error.
3. See the `fileParallelism` note above — this was the root cause of the
   one serious flakiness incident encountered while building this suite.
