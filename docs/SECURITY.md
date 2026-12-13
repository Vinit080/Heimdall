# Security operations

## Operator actions before staging

Treat all credentials ever embedded in the baseline or shared between installations as disclosed. Replace database passwords, application and JWT signing material, shared agent credentials, seed account passwords, monitoring credentials, integration keys and any reused equivalents. Review the history and provider logs privately. No credentials were rotated remotely. Do not publish secrets in findings. The checkout retains ignored local configuration. Historical Git objects and backup copies still contain original data.

1. Inventory encrypted integration records on a protected snapshot. Preserve the old decryption key offline for an authorized, tested re-encryption procedure before retiring it. Do not fall back to plaintext. The new integration reader fails closed.
2. Issue replacement database and integration credentials at the owning services, install new independent signing keys, revoke sessions and API keys, and review existing administrator ownership. Reset weak or plaintext-era accounts. Keep any existing TOTP recovery procedure under separate administrative control.
3. Re-enroll authorized endpoints with one credential per hostname. Stop all previous interactive agents, old consumers, unreviewed mail polling and sandbox processes. Ignored executables in agent/dist predate this branch. Use only the reviewed source.
4. Verify the new environment and retire old credentials and temporary exports according to local retention policy. Do not rewrite history as a substitute for rotation.

## Access matrix

The public demo at `/live-demo` runs entirely in browser memory with synthetic fixtures. It has no guest token or API permissions. The authenticated Demo Viewer role belongs to the separate local Demo Lab.

An operational access request records an unverified email address. Only administrators can read and decide requests. Verify the requester independently, choose the appropriate role and share the invitation code privately with the verified recipient. Approval and denial both remove the pending entry. Denial does not block future requests. Existing accounts still require the separate reset workflow.

|Role|Operational access|
|---|---|
|Admin|All SOC workspaces, grants, source enrollment, user status, rule revisions and demo reset in demo mode|
|SOC Manager|Investigations, assignment, merge, risk acceptance, approvals, audit and health|
|Tier 1 Analyst|Operational reads, alert triage and escalation, static mail review and support intake|
|Tier 2 Analyst|Tier 1 capabilities, imports, investigations, evidence, findings, intelligence, exposures and response requests|
|Auditor|Read incidents, permitted summary and investigation reports, audit, own account|
|Demo Viewer|Read-only workspace in demo mode, own account management|

All users may manage their own passwords via administrator reset codes and configure their own TOTP. Grants expire in 30 minutes. JWTs expire after one hour. A pending MFA token works only for verification, expires after five minutes and is consumed once. Logout and account changes revoke database sessions. Passwords are bcrypt hashes with a 72-byte input ceiling. Requests use explicit bearer credentials kept in browser session storage. There is no ambient authentication cookie. Same-origin browser access, frame denial, nosniff, no-referrer and CSP reduce exposure. Session storage is accessible to successful same-origin script injection. Do not add raw HTML rendering or third-party scripts.

Source keys and ticket codes are returned once and stored by digest. Redaction filters unknown fields and common credential patterns. It cannot reliably identify every secret in free text. Use sanitized input, protect raw views, classify downloaded reports and purge local browser data after shared demonstrations. Saved filters are stored locally per user and mode.

The audit stream records mutation attempts and report and attachment downloads. A database outage can prevent audit writes. This is an application history, not a tamper-proof ledger. The retention CLI previews up to 500 unlinked events older than SOC_RETENTION_DAYS by ingestion timestamp, default 90. `flask --app run retention --apply` removes that batch. Review backups and authorization first. Evidence-linked events, exposures, history, users and audit data are excluded. Retention for these other classes requires an operator policy.

The local analysis helper sees authorized facts. An optional SOC_OLLAMA_MODEL reorders a fixed set of checklists using only known rule IDs and predefined text on loopback. Invalid output is ignored. No supplied URLs are followed. No remote model, execution or blocking action is available. TOTP secrets, incident text and evidence require encrypted volumes and protected backups. Forensic certification, independent custody controls and a full security assessment remain outside this build.
