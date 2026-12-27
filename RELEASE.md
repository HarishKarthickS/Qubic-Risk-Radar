# Incident desk release

The application now has an owner-scoped incident queue, shareable search and status filters, evidence detail, and acknowledge/resolve actions. The public landing page describes the self-hosted setup without simulated live metrics. Empty, loading, and recovery states support an unconfigured workspace.

Signed EasyConnect ingest resolves its owner before evaluating that owner's rules. Rule cooldowns preserve related evidence, and authenticated incident reads and updates require the verified owner. Optional AI and notification providers still need configured staging verification.

## Database release

Migration 004 extends the existing incidents table instead of recreating it. Existing rule incidents and incident_events/alerts foreign keys are retained; new AI fields are nullable. Its downgrade removes the extension only. Migration 002 now supports SQL generation for its JSON plan seed.

Before deployment, take and verify a restorable backup, inspect `alembic current`, and compare the actual incidents columns and foreign keys with migrations 001–003. On an ordinary 003 schema, rehearse `alembic upgrade head` on a restored staging copy and compare incident/evidence counts. Do not run migrations against production until that rehearsal succeeds.

If a database is already stamped 004, manually repaired, or was created with `create_all`, this edited migration will not reconcile it. Inventory and prepare a separate forward migration for its actual schema. Do not blindly stamp, downgrade, or drop tables. Restore the backup for a failed rehearsal; a schema downgrade alone is not a data recovery plan.

## Verification and remaining gates

Sixteen backend tests exercise real ASGI routes and SQL statements in an isolated in-memory database, tenant boundaries, evidence, signatures, thresholds, cooldowns, token compatibility, and the Gemini SDK contract with provider fixtures. Invalid or out-of-range AI output is rejected without storing an invented detection. Frontend and landing builds pass; both npm audits have zero findings. The patched, pinned Python environment also has zero reported pip-audit findings. CI runs fresh and upgrade/downgrade/re-upgrade checks on disposable PostgreSQL and confirms incident/evidence preservation.

Authentication now uses PyJWT with the existing configured algorithm and secret. Optional Gemini analysis uses Google's current client SDK; set both GEMINI_API_KEY and an explicitly chosen GEMINI_MODEL available to your account. A retired model is no longer silently selected. Recompile requirements.txt from requirements.in for future dependency updates, then repeat the regression suite and audit.

Production remains gated on the final CI result, schema preflight and a real staging ingest-to-triage flow, including configured AI and notification delivery. No production database, notification, or paid provider was changed. See the [PyJWT usage guide](https://pyjwt.readthedocs.io/en/stable/usage.html) and [Google SDK migration guide](https://ai.google.dev/gemini-api/docs/migrate).
