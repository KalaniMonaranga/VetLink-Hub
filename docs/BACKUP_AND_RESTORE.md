# Backup and Restore

This document covers backing up and restoring the VetLink-Hub MongoDB
database. No real credentials appear anywhere below — every command uses
obvious placeholder text that must be replaced with real values from your
secret manager.

## Atlas automated backups (recommended for production)

If the production cluster is MongoDB Atlas:

1. Enable **Cloud Backup** (continuous backups) on the cluster in the
   Atlas UI — this gives point-in-time recovery, not just periodic
   snapshots.
2. Set a backup policy: at minimum, daily snapshots retained for 7 days
   and weekly snapshots retained for at least 4 weeks. Adjust retention to
   match your compliance/data-loss-tolerance requirements — this platform
   stores medical records and prescriptions, so err toward longer
   retention rather than shorter.
3. Restrict who can trigger a restore in the Atlas project to a small,
   named set of people (project owners), not the whole engineering team.
4. Atlas backup credentials/API keys are managed entirely within Atlas's
   own access control — they are never stored in this repository or in
   application environment variables.

## Manual backups with mongodump (self-managed clusters, or ad hoc snapshots)

```bash
mongodump \
  --uri="mongodb+srv://USERNAME:PASSWORD@CLUSTER_HOST/vetlink_hub_production" \
  --out="/backups/vetlink-hub/$(date +%Y-%m-%dT%H-%M-%S)"
```

Notes:
- Replace `USERNAME`, `PASSWORD`, and `CLUSTER_HOST` with real values
  pulled from your secret manager at the moment you run the command —
  never hardcode them in a script or shell history file. Prefer passing
  the URI via an environment variable that isn't echoed
  (`--uri="$MONGODUMP_URI"`) over typing it inline where shell history
  captures it.
- `mongodump` produces a consistent snapshot per collection but is **not**
  point-in-time consistent across collections on a busy cluster unless you
  add `--oplog` (captures the oplog during the dump and replays it, giving
  a single consistent point-in-time snapshot across all collections). Use
  `--oplog` for production backups of this database, since several
  operations (booking creation, prescription signing, emergency request
  matching) touch multiple collections together.
- Store the output directory somewhere durable and access-controlled
  (encrypted object storage, not a developer's laptop).

## Restoring with mongorestore

```bash
mongorestore \
  --uri="mongodb+srv://USERNAME:PASSWORD@CLUSTER_HOST/vetlink_hub_production" \
  --drop \
  "/backups/vetlink-hub/2026-07-29T02-00-00"
```

- `--drop` removes existing collections before restoring — only use this
  when you intend a full replace. Omit it if you're restoring into an
  empty database or want to merge (merging is rarely what you want for a
  disaster-recovery restore).
- **Never** run a restore directly against production without first
  restoring into a scratch/staging database and verifying the data looks
  correct (see verification steps below). A bad restore can be as
  destructive as the incident that made you need one.
- After `mongorestore`, run `npm run verify-db-indexes` (from the repo
  root) against the restored database — `mongorestore` recreates indexes
  that were present in the dump, but it's worth confirming nothing is
  missing before resuming traffic. This script only ever adds missing
  indexes or reports extras; it never drops anything, so it's safe to run
  against a freshly restored database.

## Backup frequency

| Environment | Frequency | Retention |
|---|---|---|
| Production | Continuous (Atlas Cloud Backup) or daily `mongodump --oplog` | ≥7 daily, ≥4 weekly |
| Staging | Weekly, or before a risky migration | 2 weeks |
| Local development | Not backed up — recreate with `npm run seed-*` scripts | — |

## Pre-deployment backups

Before any deployment that includes a database migration or a schema
change with data implications, take an explicit on-demand backup (Atlas
on-demand snapshot, or `mongodump --oplog`) immediately beforehand, even
if a scheduled backup ran recently. Record the backup's timestamp/snapshot
ID in the deployment notes so a rollback target is unambiguous.

## Restoration verification checklist

After any restore (disaster recovery or routine drill):

- [ ] `GET /api/v1/readiness` returns `200` against the restored database.
- [ ] `npm run verify-db-indexes` reports no missing indexes.
- [ ] Spot-check document counts in a few high-traffic collections
      (`users`, `pets`, `appointments`) against the last known-good count.
- [ ] Log in as a test account and confirm authentication works (this
      exercises the full read path: user lookup, password hash
      comparison, refresh token issuance).
- [ ] Confirm no secret values (connection strings, JWT secrets) were
      written to any log file or terminal history during the restore
      process.

## Disaster recovery checklist

1. Identify the last known-good backup/snapshot and its timestamp.
2. Provision (or repoint) a database target for the restore — never
   restore directly over a still-partially-functioning production
   database; restore to a new target first if there's any doubt about
   the extent of the incident.
3. Run the restore (Atlas point-in-time restore UI, or `mongorestore`
   per above).
4. Run the full restoration verification checklist above.
5. Repoint `MONGODB_URI` (via your secret manager, not a committed file)
   to the restored database and redeploy the backend.
6. Confirm `/api/v1/health` and `/api/v1/readiness` on the live
   deployment.
7. Write an incident summary: what was lost (time window between the
   backup and the incident), what was recovered, and what backup-policy
   changes (if any) should follow.
