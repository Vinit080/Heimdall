# Delivery tracker

Branch `codex/heimdall-2` · baseline `a01db97` · 13 December 2026. The operational core and offline academic walkthrough are implemented. The wider hosted product remains IN PROGRESS. VERIFIED always refers to the listed checks, not an entire production environment.

|Phase|Status|Scope and evidence|
|---|---|---|
|0 Audit|VERIFIED|Recursive tracked inventory, architecture and risk review, baseline build and 38 tests, original SQLite backup integrity. `92ef1a4`|
|1 Stabilization|VERIFIED|SQLite upgrade on fresh and populated copies, login, challenge isolation, invitation and reset, account revocation and API errors. `57bb54e` and final regressions|
|2 Core SOC|VERIFIED|Ingestion, quarantine, UTC, deduplication, role gates, findings, alert links, evidence, escalation, lifecycle and retention. `b1f9081` and final regressions|
|3 Analyst UI|VERIFIED|Chrome sign-in, theme persistence, import, alert filtering, investigation, route transitions, error recovery and overview width. `3569017` and browser suite|
|4 Security modules|VERIFIED|Static email, IOC match, exposure import, ATT&CK mapping, canary, foreground sensor with in-process test transport and offline sweep. `b8fd503` and final regressions|
|5 Operations|VERIFIED|Approval separation, idempotent simulation, private ticket receipt, notifications, stream cursor, grounded fallback and exports. `651c48a` and final regressions|
|6 Demo Lab|VERIFIED|All six lifecycles through PDF in API tests, Chrome replay of all six and full A workflow, demo launcher storage, reset guard, 100,057-event database. `34c5b4f` and [evaluation](EVALUATION.md)|
|7 Local regression|VERIFIED|56 Python tests, 3 browser tests across two modes, lint, frozen build, static and dependency checks, OpenAPI validation and schema revision 0004 on the copied database|
|7 Hosted readiness|BLOCKED|Docker CLI, PostgreSQL server and Redis unavailable on this host. No hosted validation, public traffic or remote release. CI definition added and not run on GitHub.|

## Reference UI follow-up

- VERIFIED · Public navigation and the eight platform selections, four published team contacts, 13 architecture dialogs, desktop and mobile dimensions, overview filters, technique and endpoint pivots, Chrome demo workflow, and automated accessibility checks on selected pages. See [visual acceptance](design/VISUAL_ACCEPTANCE.md) for captures, comparisons and limitations.
- IMPLEMENTED · Restored public pages, shared matte design system, approval-based response and investigation views, app screenshot previews, settings and isolated support access. Added a Windows MIME type fix for WebP in the bundled demo. The earlier phase counts above describe the original restructuring checkpoint.
- NOT STARTED · Manual assistive technology audit and cross-browser physical device validation. Individual social URLs and approved photos were unavailable. The public team profiles use monograms and project email links.

## Remaining work by area

- IMPLEMENTED · Compose runtime, Redis-backed limits, Celery scheduler and retry configuration, private proxy headers, optional local model ordering, Cowrie forwarder, rule revision preview and exports. These require separate integration or soak testing. The health view shows queue depth, not end-to-end processing time.
- IN PROGRESS · EDR has foreground health, optional process names and timestamp-based file changes. Long-running sensor reliability, richer security-log collectors, software inventory and independent host testing remain open. No real response channel.
- IN PROGRESS · SIEM and hunting support normalized webhooks, files, pivots, saved browser views and analyst findings. Dedicated Windows/Linux/Suricata parsers, cross-batch late-event reconciliation, richer allowlisted grammar, server-synced saved hunts, hunt history, virtualization and distributed scale tests remain open.
- IN PROGRESS · Intelligence uses local exact matches and attributed records. ATT&CK includes the v17.1 name, tactic and reference index, selected rule mappings and event pivots. External provider adapters, enrichment caching, STIX validation, Navigator layers, full technique prose, telemetry observability scoring and automated NVD, KEV and EPSS applicability are absent.
- IN PROGRESS · Incident links are rendered as an expandable evidence hierarchy and timelines. The application lacks a freeform graph canvas, formal custody signing and large asynchronous report jobs. Report layouts are primarily text and tables. The local assistant ranks fixed recommendations, without a generative conversational interface.
- IN PROGRESS · Supports manual, auditable dry runs and internal notifications. Configurable multistep playbook editing, granular notification preferences, reliable external mail delivery, public evidence attachment and advanced anti-spam are incomplete. Support tracking uses a private receipt, not reporter accounts.
- IN PROGRESS · The dashboard has clickable counts and intervals but lacks a global cross-route time policy, direct response and ATT&CK widgets, calibrated MTTD and custom dashboard composition. Active filters use URLs and local views. Reusable UI coverage, screen-reader testing, separate component suites and all-device accessibility review remain incomplete.
- NOT STARTED · Automated legacy record backfill, external secret rotation, live tenant migration, production disaster recovery exercise, immutable audit infrastructure and broad deployment certification. Original data remains separate. No production authorization is implied.

## Release decision

Use the controlled demo locally. Do not release to public domains before rotation, a staging migration and restore, broker and proxy validation, access review and explicit deployment approval. See [security](SECURITY.md), [architecture](ARCHITECTURE.md), [deployment](DEPLOYMENT.md), [audit](AUDIT_REPORT.md) and [module inventory](FEATURE_INVENTORY.md).
