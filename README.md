# HEIMDALL 2.0

**Unified Security Operations Platform**

Detect. Investigate. Respond.

HEIMDALL is an academic SOC project for following a security observation from collection through investigation, an approved dry run and a documented resolution. The engineering problem is continuity of evidence. Disconnected log searches, dashboards and case notes make it difficult to show what led to an alert, what an analyst decided and why a case was closed. Here the event, rule snapshot, alert, case timeline and report share identifiers.

[Visual acceptance and responsive captures](docs/design/VISUAL_ACCEPTANCE.md) · [Reference comparison](docs/design/comparison/home.png)

![Operations overview after the six synthetic replays](docs/assets/overview.png)

## Console access

Anyone can select **Explore Live Demo** at `/live-demo`. The browser holds six synthetic alerts and simulated incident changes in memory. Refresh or leave the demo to reset it. No sign-in or API connection is needed.

For operational data, choose **Access Console → Request console access**. An administrator verifies the requester in **Settings → Console access requests**, selects a role and approves or denies the request. On approval, the admin shares the single-use invitation code privately with the verified recipient. Use **Use an invitation or reset code** on the sign-in page within 30 minutes. Existing accounts and direct admin invitations still work.

Existing installations need migration `0005`. Run `python -m flask --app run db upgrade` from `backend` in the configured environment before starting the updated service.

## Run the offline demonstration

On this checkout the dependencies and frontend have already been built. From the repository root run the following in PowerShell.

```powershell
.\backend\.venv\Scripts\python.exe .\backend\demo.py
```

Choose your own local administrator name and password on first run. Open the [homepage](http://127.0.0.1:8080/) for the guest demo or sign in to the [Demo Lab](http://127.0.0.1:8080/demo-lab) for the full replay exercises. Leave the terminal open. No internet connection is required for the exercises after setup. Use Ctrl+C to stop. Demo Lab storage is `backend/instance/demo.db`. Never use operational data in this workspace.

For a fresh clone, install Python 3.12, Node 24 and pnpm 11.2.2 and build once.

```powershell
python -m venv backend/.venv
.\backend\.venv\Scripts\python.exe -m pip install -r backend/requirements.lock
pnpm --dir frontend install --frozen-lockfile
pnpm --dir frontend build
.\backend\.venv\Scripts\python.exe .\backend\demo.py
```

On Linux use `backend/.venv/bin/python`. Installation needs package access. No paid keys, model, container daemon or external sensors are required for the lab.

Start scenario A, inspect the five failures, create an incident and record a finding. Check the evidence, request and approve a simulated response, close the incident and download the PDF. The [demonstration guide](docs/DEMO_GUIDE.md) covers all six scenarios and reset behavior.

![Isolated Demo Lab](docs/assets/lab.png)

## What is implemented

- Authenticated, source-specific collection and bounded imports for JSON, JSONL and CSV. The explorer supports URL filters, saved browser views, sortable paged results and redacted details.
- Versioned structured rules, entity grouping, time windows, duplicate suppression and alert evidence. Local IOC matches cite the contributing source. Technique mappings use an offline Enterprise ATT&CK 17.1 extract.
- Analyst triage, escalation, findings, merging, attachment hashes, timelines, investigation checklists, stage transitions and justified reopening.
- A foreground Windows-oriented collector, canary integration, Cowrie connection importer, static email inspection and asset-specific exposure tracking.
- Invitation and reset codes, optional TOTP, revocable sessions, six operational roles, isolated support tickets, notifications and audit records.
- Explicit approval and simulation history. Reports download as JSON, CSV or PDF. Optional local model ranking only reorders predefined review steps.

[Alert drawer](docs/assets/alert.png) · [Incident workspace](docs/assets/incident.png)

## Architecture and verification

The React 19 and TypeScript client uses Vite, React Router, TanStack Query, Lucide, bundled fonts and semantic CSS tokens. A Flask factory serves SQLAlchemy, Alembic and authenticated SSE. SQLite runs the local demo. Compose targets PostgreSQL with JSONB, Redis, Celery, Nginx and Gunicorn. [Architecture and diagrams](docs/ARCHITECTURE.md) · [API reference](docs/API_REFERENCE.md) · [OpenAPI](docs/openapi.json).

The [evaluation](docs/EVALUATION.md) includes actual test commands, machine configuration, synthetic detection cases and a 100,000-event throughput run. The [deployment guide](docs/DEPLOYMENT.md) covers separate development and operational configurations, backups and restore. [Security controls](docs/SECURITY.md) · [Threat model](docs/THREAT_MODEL.md) · [Endpoint setup](agent/README.md).

## Scope and next work

This branch is suitable for a controlled demonstration. Real containment, dynamic execution and automatic external submissions are disabled. The local detector depends on correct upstream classifications. It does not prove compromise or real-world detection accuracy. Broader provider integrations, richer software inventory, stream handling for late events, production-scale searches, full history backfill and hosted validation remain open.

See [delivery status](docs/IMPLEMENTATION_STATUS.md), [baseline audit](docs/AUDIT_REPORT.md), [module decisions](docs/FEATURE_INVENTORY.md), [phase plan](docs/RESTRUCTURE_PLAN.md) and [viva preparation](docs/VIVA_PREPARATION.md). This branch has no automatic production release step.
