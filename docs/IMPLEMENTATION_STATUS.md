# Delivery checkpoints

Allowed statuses are NOT STARTED, IN PROGRESS, IMPLEMENTED, VERIFIED and BLOCKED. Verification is limited to the checks named.

0 VERIFIED · source inventory, SQLite backup integrity, baseline test/build/lint. See AUDIT_REPORT.md.
1–7 NOT STARTED. Docker runtime BLOCKED locally.
1 VERIFIED for in-memory login, pending MFA rejection, compatibility gates and fresh + populated SQLite upgrade (row counts and integrity preserved). 31 tests passed after retiring insecure public route expectations. Invitation UI pending. PostgreSQL untested.
2 VERIFIED for core API batch, UTC, rejection, deduplication, escalation, lifecycle, revocation and read restrictions on SQLite (2 integration tests). UI integration follows. Late events across batches require replay.
