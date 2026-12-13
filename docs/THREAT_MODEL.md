# Threat model

## Assets and boundaries

Protected assets include authentication factors and grants, source keys, identity and role records, pre-migration data, support contact information, evidence, incident history, provider configuration, report exports, audit events and the availability of monitoring. External reporters, authenticated browsers, administrator operations, enrolled sensors, SQL persistence, the Redis worker network, optional local ranking service and the isolated lab have distinct trust levels.

|Boundary and abuse case|Controls in the branch|Residual risk and release check|
|---|---|---|
|Anonymous client obtains analyst access|Closed registration, interactive bootstrap, hashed one-time grants, bcrypt, login limits, TOTP challenge isolation|Protect delivery of codes. Establish recovery and test reverse proxy client attribution.|
|Lost bearer or privilege change|One-hour bearer, server session check and revocation, fixed v1 role policy, validation on every protected endpoint|A compromised browser can read session storage. Test logout across tabs and shared devices.|
|Forged sensor data or retry storm|Per-source digests, rotation, endpoint hostname binding, bounded requests and idempotency fingerprints|A valid sensor can lie about observations. Verify enrollment ownership and source reliability.|
|Malformed telemetry, spreadsheet injection, oversized evidence|Field allowlist, IP and timestamp parsing, bounded input, SQLAlchemy expressions, text rendering, CSV prefix escaping, no executable serving|Free text may include secrets and deceptive content. MIME, Unicode and parser resource edge cases need further testing.|
|Ticket enumeration|Separate table and hashed high-entropy tracking code, status only, rate limits|A stolen receipt reveals disposition. Add abuse monitoring before public release.|
|External egress or indirect prompt injection|No submitted link fetch, no mail execution, no automatic reputation upload. Optional model accepts known categories and ranks only predefined steps.|No live model integration test. Keep optional services isolated. Inspect the legacy IMAP configuration before enabling any separate process.|
|Analyst requests unsafe response|Explicit observed entity, confirmation, reviewer role, separation outside demo, conditional one-time decision, simulation only|No real response transport. Adding one changes the threat model and needs separate review.|
|Evidence modification|Upload actor, SHA-256, retained content, append-only application activity and download audits|A privileged database operator can alter ordinary records. No certified custody or external audit sink.|
|Demo crosses into operations|Dedicated SQLite path, disabled source ingestion and public intake, no control channel, reset verifies mode and provenance|Protect host filesystem and avoid attaching live storage. Demo administrators can reset the whole lab.|
|Resource exhaustion|Input and export caps, paged reads, queue retry bounds, SSE cursor and polling|Large incident histories, substring searches and concurrent SSE streams still require capacity tests.|
|Backup, source or deployment disclosure|Removed credential fallbacks, isolated generated configuration, ignored databases, restricted containers and redacted failure messages|Rotate historical secrets. Test restore, production grants, database TLS, retention and incident response for the SOC itself.|

## Monitoring and failure handling

Check public liveness and readiness separately. Query System Health with manager privileges. Investigate rejection counts and audit failures. Disable a compromised account or rotate the specific source key. Preserve affected evidence and establish a trusted timeline from independent records. Treat unknown intelligence and unavailable services as gaps. The [security guide](SECURITY.md) records rotation and retention responsibilities.
