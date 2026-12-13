# Baseline inventory

Paths grouped by responsibility. Decisions describe migration intent. The original commit retains source for retired surfaces.

|Path or module|Decision|Destination|
|---|---|---|
|backend/app factory, config, middleware, utils/logger, run, migrations|IMPROVE|Explicit schema, requests and errors|
|api/auth, admin, apikeys, models/user, role, session, audit, error_log, utils/decorators, permissions|IMPROVE|Session checks and restricted compatibility routes|
|api/cases, threats, models/case, threat_event, ioc|MERGE|Preserve historical reads, use linked v1 records for new investigations|
|api/dashboard, health|REPLACE|Measured overview and readiness|
|api/attack_graph, internal, sockets/sandbox|REMOVE|Evidence-derived graph, no arbitrary broadcast or network execution|
|api/edr, sockets/edr, agent, models/agent|IMPROVE|Outbound-only telemetry|
|api/honeypot, canary, models/canary_token, scripts/cowrie_forwarder|MERGE|Deception event pipeline, retain static file analysis|
|api/intel, ai|REPLACE|Local attribution and explainable mail inspection|
|api/support, frontend pages/support|REPLACE|Private intake and restricted tracking|
|api/integrations, models/integration, scripts/imap_monitor, migrate_passwords, services/notifier|DEFER|Preserve encrypted records pending operator review|
|celery_worker, tasks, run_consumer, Kafka|DEFER|Optional workers after delivery testing|
|scripts/tarpit, threat_generator, seed_db, seed_founders, rename.py, generate_pdf, pytest.log|REMOVE|No default seeding, destructive scripts or generated logs|
|scripts/seed_rbac|DEFER|Separate compatibility roles|
|frontend App, main, index, layouts, store, services, hooks, ProtectedRoute, socketUrl|REPLACE|Query-based authenticated shell|
|components/auth, common, dashboard, pages/auth, landing, Dashboard, demo, NotFoundPage|REPLACE|One login, overview and deterministic lab|
|pages/intelligence/CyberGlobe, VirtualSoc, Sandbox, decorative public imagery and starter assets|REMOVE|No simulated production activity|
|pages/cases, threats, hunting, tools, intelligence/{AttackGraph,FleetManager,HoneypotDashboard,MitreMatrix}|MERGE|Shared investigations, events, intelligence, endpoints|
|pages/settings|IMPROVE|Account, access, source management|
|pages/legal, components/ui, lib/utils, Tailwind primitives, docs/assets|KEEP|Retain source and review public wording before release|
|frontend public metadata, service worker, Vite, nginx, manifests|IMPROVE|Same-origin offline assets, no sensitive caches|
|Dockerfiles, compose, CI, dependabot, README, tests|IMPROVE|Reproducible build and regression gates|
|infra, render.yaml, vercel.json, keep_alive workflow, agent spec|DEFER|No cloud changes without review|


## Final disposition after the phase checkpoints

The table records initial decisions. These items changed during implementation.

|Path or module|Decision|Result|
|---|---|---|
|backend/app/celery_worker.py, backend/app/tasks|IMPROVE|Optional endpoint freshness check with a scheduled task. The broker still needs integration testing.|
|backend/run_consumer.py, Kafka, .github/workflows/keep_alive.yml|REMOVE|Retired unused consumer and periodic public requests. Ingest through authenticated HTTP or a file import.|
|backend/app/api/ai.py, edr.py, cases.py, threats.py|KEEP|Restricted compatibility routes. New analyst workflows use backend/app/soc and /api/v1.|
|backend/app/sockets/edr.py|REMOVE|The new collector sends outbound observations. No endpoint command socket remains.|
|infra, render.yaml, frontend/vercel.json|IMPROVE|Updated templates only. No remote infrastructure changes.|
|agent/heimdall_agent.spec|DEFER|Use the Python source. Previously built binaries do not include this implementation.|
