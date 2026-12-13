# Delivery checkpoints

Allowed statuses are NOT STARTED, IN PROGRESS, IMPLEMENTED, VERIFIED and BLOCKED. Verification is limited to the checks named.

0 VERIFIED Â· source inventory, SQLite backup integrity, baseline test/build/lint. See AUDIT_REPORT.md.
1â€“7 NOT STARTED. Docker runtime BLOCKED locally.
1 VERIFIED for in-memory login, pending MFA rejection, compatibility gates and fresh + populated SQLite upgrade (row counts and integrity preserved). 31 tests passed after retiring insecure public route expectations. Invitation UI pending. PostgreSQL untested.
2 VERIFIED for core API batch, UTC, rejection, deduplication, escalation, lifecycle, revocation and read restrictions on SQLite (2 integration tests). UI integration follows. Late events across batches require replay.
3 VERIFIED build, Chrome login guard, theme persistence, upload, alert inspection, incident transition and overview width at 390, 1280, 1440 and 1920. Report buttons and module pivots depend on phases 4–5.
4 VERIFIED local mail, duplicate inspection, IOC correlation, exposure status and canary fixture plus TypeScript. IMPLEMENTED outbound foreground sensor, field telemetry pilot pending. No external provider calls.
5 VERIFIED approval separation, idempotency, report signatures, ticket tracking, TypeScript build. IMPLEMENTED optional constrained local ranking and SSE with polling. Ollama service not exercised.
6 VERIFIED six synthetic API lifecycles with PDF, isolation guards, Chrome replay of A–F and A through export. Fresh dependency install 44 backend tests passed. See DEMO_GUIDE.md. Local launcher verification follows.
