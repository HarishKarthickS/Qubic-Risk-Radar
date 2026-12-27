# Incident desk release

The application now has an owner-scoped incident queue, shareable search and status filters, evidence detail, and acknowledge/resolve actions. The public landing page describes the self-hosted setup without simulated live metrics. Empty, loading, and recovery states support an unconfigured workspace.

Signed EasyConnect ingest resolves its owner before evaluating that owner's rules. Rule cooldowns preserve related evidence, and authenticated incident reads and updates require the verified owner. Optional AI and notification providers still need configured staging verification.

## Database release

Migration 004 extends the existing incidents table instead of recreating it. Existing rule incidents and incident_events/alerts foreign keys are retained; new AI fields are nullable. Its downgrade removes the extension only. Migration 002 now supports SQL generation for its JSON plan seed.

Before deployment, take and verify a restorable backup, inspect `alembic current`, and compare the actual incidents columns and foreign keys with migrations 001–003. On an ordinary 003 schema, rehearse `alembic upgrade head` on a restored staging copy and compare incident/evidence counts. Do not run migrations against production until that rehearsal succeeds.

If a database is already stamped 004, manually repaired, or was created with `create_all`, this edited migration will not reconcile it. Inventory and prepare a separate forward migration for its actual schema. Do not blindly stamp, downgrade, or drop tables. Restore the backup for a failed rehearsal; a schema downgrade alone is not a data recovery plan.

## Verification and remaining gates

Eight backend tests exercise the real ASGI routes and SQL statements in an isolated in-memory database, including tenant boundaries, evidence, signatures, thresholds, and cooldowns. Frontend and landing builds pass; both npm audits have zero findings. CI additionally runs fresh and upgrade/downgrade/re-upgrade checks on disposable PostgreSQL and confirms incident/evidence preservation.

Production remains gated on that PostgreSQL CI result, a real staging ingest-to-triage flow, provider delivery tests, and a separate audit/update of the older Python dependency stack. No production database, notification, or paid provider was changed.
