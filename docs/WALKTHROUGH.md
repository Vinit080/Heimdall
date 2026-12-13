# HEIMDALL 2.0 — Application Walkthrough & Component Manual

This document explains how HEIMDALL works end-to-end, how to operate every feature using real telemetry (with zero mock data), and what each frontend, backend, and collector component does.

An interactive version of this walkthrough is built directly into the web application at `/walkthrough` (and from the **Walkthrough** navigation item inside the authenticated SOC console).

---

## 1. End-to-End Application Architecture

HEIMDALL connects telemetry collection, schema normalization, local threat intelligence, sliding-window rule correlation, incident investigation, two-person response playbook approval, and report export through relational foreign keys (`Source -> Event -> Alert -> Incident -> Execution -> Report`).

```text
External Collectors / Analysts
  ├─ Windows/Linux Agent (heimdall_agent.py) ──[X-Source-Key]──┐
  ├─ Cowrie Forwarder (cowrie_forwarder.py)  ──[X-Source-Key]──┼─► POST /api/v1/ingest
  ├─ Webhooks / Syslog / Firewall            ──[X-Source-Key]──┘
  ├─ Dataset Upload (.json/.jsonl/.csv)      ──[JWT Bearer]─────► POST /api/v1/events (@manual)
  ├─ Static Email Inspection (.eml / text)   ──[JWT Bearer]─────► POST /api/v1/phishing (@mail)
  └─ Vulnerability Scan Entry (CVE)          ──[JWT Bearer]─────► POST /api/v1/vulnerabilities (@scan-import)
                                                                       │
                                                                       ▼
                                                        normalize() & redact()
                                                        ├─ Invalid ──► quarantine (Reject)
                                                        ├─ Duplicate ─► dropped by fingerprint
                                                        └─ Valid ────► events (UTC, JSONB)
                                                                       │
                                                                       ▼
                                                        enrich() & evaluate()
                                                        ├─ Malicious IOC match ──► ioc.match alert
                                                        ├─ exposure.reported ───► exposures row
                                                        └─ Sliding-window rule ─► alerts + alert_events
                                                                       │
                                                                       ▼
                                                        Triage & Escalation
                                                        ├─ Alert Center (/alerts) & Hunting (/hunting)
                                                        ├─ Incident Case (/incidents/:id) · 7 stages
                                                        ├─ Evidence (SHA-256) + AI Brief (/brief)
                                                        ├─ Playbooks (/playbooks) · 2-person approval
                                                        └─ PDF / CSV / JSON Reports (/reports) + audit_log
```

---

## 2. Step-by-Step Operational Guide (Zero Mock Data)

Follow these steps from a clean database to demonstrate and run the full platform:

1. **Sign In & Configure Security (`/login`, `/settings`)**
   - Open `/login` and sign in with your `Admin` credentials (username or email + password).
   - Open **Settings** (`/settings`) to configure UI theme (`dark`, `light`, `contrast`, `system`) and density (`compact`, `comfortable`), and click your top-right avatar to toggle **UTC** vs **Local** timestamps.
   - Under **Authentication**, click **Set up authenticator**, add the Base32 secret to a TOTP app, and verify a 6-digit code. Active JWT sessions appear below and can be revoked individually.

2. **Enroll a Telemetry Source (`/sources`)**
   - Open **Data Sources** (`/sources`, `Admin` only for mutations).
   - Enter a source name (use the exact machine hostname when enrolling `endpoint` sources) and pick a kind: `webhook`, `endpoint`, `deception`, `syslog`, or `firewall`.
   - Click **Enroll source** and copy the one-time `X-Source-Key` immediately (only its SHA-256 `digest` is stored in PostgreSQL/SQLite).

3. **Ingest Real Telemetry (`/events`, `/api/v1/ingest`, or `agent/heimdall_agent.py`)**
   - **Option A — Browser Dataset Import:** Open **Event Explorer** (`/events`) and click **Import dataset** to upload `.json`, `.jsonl`, or `.csv` files (up to `BATCH_SIZE` = 500 observations per batch).
   - **Option B — HTTP API Ingestion:** Send JSON events to `POST /api/v1/ingest` with header `X-Source-Key: <key>`.
   - **Option C — Endpoint Agent:** Set `$env:HEIMDALL_SOURCE_KEY` and run `python agent/heimdall_agent.py --api <origin> --watch <dir> --process <proc>`.
   - **Option D — Cowrie Forwarder:** Run `python backend/scripts/cowrie_forwarder.py <cowrie.json> --api <origin>`.
   - Invalid schemas or out-of-bounds timestamps are isolated in **Recent quarantine** (`/sources`) without failing valid rows in the same batch.

4. **Monitor & Tune Detection Rules (`/rules`)**
   - Expand any of the 14 built-in correlation rules in **Detection Rules**.
   - Click **Test historical windows** (`GET /api/v1/rules/<action>`) to preview matching windows over the last 1,000 events of that action.
   - As `Admin`, modify `Threshold` (1–100), `Seconds` (1–86400), `Severity`, or `Enabled`, and click **Save revision** (`PATCH /api/v1/rules/<action>`) to create an immutable version snapshot in `rule_revisions`.

5. **Triage Alerts & Hunt Raw Events (`/alerts`, `/hunting`)**
   - In **Alert Center** (`/alerts`), filter by field, severity, status, time range, or MITRE technique, save recurring queries via **Save view**, or customize columns via **Columns**.
   - Click `AL-<id>` to open the detail drawer: verify **Why this alert fired** (rule version, threshold, window, benign caveat), inspect up to 200 supporting events, review local IOC matches, add notes, or update status.
   - In **Event Explorer** or **Threat Hunting** (`/hunting`), click any `EV-<id>` and submit **Record finding** (`POST /api/v1/events/<id>/finding`) to create an `analyst.finding` alert manually.

6. **Escalate & Investigate Incidents (`/incidents/:id`, `/investigations`)**
   - Click **Create incident** from an alert drawer (or escalate a helpdesk ticket in `/tickets`).
   - Open `/incidents/<id>` to advance sequentially across the 7 lifecycle stages: `New -> Triaged -> Investigating -> Containment -> Remediation -> Recovery -> Closed`.
   - Use the **Evidence** tab to upload `.txt`, `.log`, `.csv`, or `.json` files (stored with SHA-256 integrity hashes), check **Investigation checklist** items (`Evidence reviewed`, `Scope confirmed`, `Recovery verified`), and click **Review evidence gaps** (`Brief`) for grounded facts and missing documentation checks.

7. **Request & Approve a Response Playbook (`/playbooks`)**
   - From the incident's **Response actions** tab, navigate to `/playbooks?incident_id=<id>`.
   - Select an observed entity target and click **Request simulation**.
   - A **second** `SOC Manager` or `Admin` (operational mode blocks self-approval) reviews the `Pending` row and clicks **Approve simulation** or **Reject**. No host commands are executed; the decision is recorded as a dry-run simulation and checklist recommendation.

8. **Use Threat Intelligence, ATT&CK, Vulnerabilities & Phishing (`/intelligence`, `/attack-matrix`, `/vulnerabilities`, `/phishing`)**
   - **Threat Intelligence:** Record `IP`, `Domain`, `Email`, `SHA-256`, or `URL` IOCs with attribution and confidence %. Future matching events with `Malicious` classification automatically trigger `ioc.match` alerts.
   - **MITRE ATT&CK:** Filter Enterprise v17.1 techniques by `Mapped`, `Observed`, `Uncovered`, or `All`, and pivot to linked rules, alerts, events, and incidents.
   - **Vulnerabilities:** Record CVEs (`CVE-YYYY-NNNN+`) or review scanner `exposure.reported` items, assign owners, set due dates, and update dispositions (`Potential`, `Confirmed`, `Remediated`, `False positive`, `Risk accepted`).
   - **Phishing Analysis:** Paste raw headers/body or upload `.eml` for offline static inspection (From vs Reply-To alignment, SPF/DKIM/DMARC verdicts, defanged `hxxp://` URLs, and attachment SHA-256 hashes).

9. **Close Case, Export Reports & Audit Operations (`/reports`, `/audit`, `/health`, `/settings`)**
   - Ensure `Evidence reviewed` is checked and no playbook executions remain `Pending`, then click **Move to Closed** and enter a resolution summary.
   - Click **Download PDF** on the incident page, or open **Reports** (`/reports`) to export PDF, CSV, or JSON across any time range.
   - Review system mutations in **Audit Logs** (`/audit`), DB/Redis status in **System Health** (`/health`), and pending user sign-ups in **Settings -> Console access requests**.

---

## 3. Complete Component Reference

### Public & Entry Components

| Component | Route / File | Role Access | Purpose & Usage |
|---|---|---|---|
| **Public Portal** | `/`, `/platform`, `/architecture`, `/research`, `/team`, `/documentation`, `/demo-guide` (`frontend/src/public/Public.tsx`, `content.ts`) | Public | Showcases capabilities (8 tabs + screenshot dialogs), interactive 13-node architecture diagram, benchmark methodology, team contacts, and docs. |
| **Application Walkthrough** | `/walkthrough` (aliases `/live-demo`, `/demo`, `/preview`; `frontend/src/Walkthrough.tsx`, `walkthroughData.ts`) | Public + All roles | Mock-free interactive guide covering the 9-stage pipeline, 14 engine rules, 9-step operational walkthrough, searchable 27-component catalog, RBAC matrix, and live DB readiness counters when signed in. |
| **Login & Activation** | `/login` (`frontend/src/App.tsx`, `backend/app/api/auth.py`, `backend/app/soc/accounts.py`) | Public | Password + optional 6-digit TOTP login, invitation-only access requests (`POST /api/v1/access-requests`), and 30-min code activation (`POST /api/v1/accept`, 12–72 byte passwords). |
| **Public Support Portal** | `/support` (`frontend/src/soc/Operations.tsx`, `backend/app/soc/operations.py`) | Public (disabled in Demo Lab) | Submits security reports (`POST /api/v1/support/tickets`), issuing an `HD-<id>` reference and one-time secret code for anonymous status tracking (`POST /api/v1/support/track`). |

### Console Shell & Shared UI

| Component | Route / File | Role Access | Purpose & Usage |
|---|---|---|---|
| **SOC Shell, Sidebar & Topbar** | All authenticated routes (`frontend/src/App.tsx`) | All authenticated roles | Role-filtered left navigation, collapsible sidebar (`localStorage`), environment badge, timezone switcher (`UTC`/`Local`), and sign-out (`POST /api/v1/auth/logout`). |
| **Command Palette** | `Ctrl+K` / `Cmd+K` (`frontend/src/App.tsx`) | All authenticated roles | Jump to pages or search records directly; supports `INC-<id>`, `AL-<id>`, `EV-<id>`, or keyword queries. |
| **Notification Center & SSE** | Header bell + `/notifications` (`frontend/src/soc/Operations.tsx`, `operations.py`) | All except `Auditor` | Subscribes to `/api/v1/updates` (cursor-only SSE over `change_log`) to refresh queries automatically, and lists detections/assignments/escalations/approvals with per-user read tracking (`receipts`). |
| **Shared Primitives & Client** | `frontend/src/soc/client.ts`, `components.tsx`, `shared.ts` | Internal | Bearer auth wrapper, auto-401 sign-out, double-submit prevention (`useAction`), native `<dialog>` modals/drawers, entity `Pivot` links, `Technical` copy buttons, `Time` formatting, and `DataTable`. |

### Operations & Investigation

| Component | Route / File | Role Access | Purpose & Usage |
|---|---|---|---|
| **Operations Overview** | `/overview` (`frontend/src/soc/Overview.tsx`, `telemetry.py`) | Tier 1+, Tier 2+, Manager, Admin | Clickable KPI cards (Incidents, Critical Alerts, Endpoints Online, Events Processed), 24-bucket timeline bar chart, severity donut chart, top rules, priority queue, source health, and MTTA/MTTR metrics. |
| **Alert Center** | `/alerts`, `/alerts/:id` (`frontend/src/soc/Queue.tsx`, `investigation.py`) | Tier 1+ (triage/escalate), Manager+ (assign) | Filterable/sortable alert queue with Saved Views, column picker, CSV/JSON exports, bulk Acknowledge/Assign, and slide-over drawer showing rule snapshot, 200 supporting events, IOC matches, notes, and **Create incident**. |
| **Incidents & Case Workspace** | `/incidents`, `/incidents/:id` (`frontend/src/soc/Queue.tsx`, `Case.tsx`, `investigation.py`) | All (view), Tier 2+ (investigate/attach/close), Manager+ (assign/merge) | 7-stage lifecycle tracker, 10 detail tabs (Overview tree + checklist, Timeline, SHA-256 Evidence upload/download, Affected assets, Related alerts, Threat intel, ATT&CK mapping, Response actions, Notes, Activity), Merge, Reopen, and PDF download. |
| **Investigations & AI Brief** | `/investigations` (`frontend/src/soc/Investigations.tsx`, `Operations.tsx`, `operations.py`) | Non-Auditor (Brief requires Tier 2+) | Split-pane active incident triage view with embedded **AI Analyst** (`POST /api/v1/incidents/<id>/brief`), listing observed facts, missing attachments/notes, and defensive recommendations (optional loopback Ollama ranking). |
| **Event Explorer** | `/events`, `/events/:id` (`frontend/src/soc/Queue.tsx`, `telemetry.py`) | Non-Auditor (import/raw requires Tier 2+) | Normalized telemetry search, `.csv`/`.json`/`.jsonl` batch upload (`POST /api/v1/events`), URL filters, Saved Views, redacted raw payload toggle for Tier 2+, and entity pivots. |
| **Threat Hunting** | `/hunting`, `/hunting/:id` (`frontend/src/soc/Queue.tsx`, `hunt.py`) | Tier 2+ (findings), Tier 1 (read) | Proactive search workspace over normalized events with **Record finding** (`POST /api/v1/events/<id>/finding`) to create `analyst.finding` alerts. |

### Intelligence & Security Modules

| Component | Route / File | Role Access | Purpose & Usage |
|---|---|---|---|
| **Endpoints** | `/endpoints`, `/endpoints/:id` (`frontend/src/soc/Security.tsx`, `telemetry.py`) | Non-Auditor | Tracks `kind='endpoint'` sources (`Online` <90s, `Stale` <300s, `Offline` >=300s), OS/CPU/RAM/disk/agent metadata, and telemetry/alert/incident/exposure pivots. |
| **Threat Intelligence** | `/intelligence` (`frontend/src/soc/Security.tsx`, `security.py`) | Non-Auditor (add: Tier 2+) | Local IOC repository (`IP`, `Domain`, `Email`, `SHA-256`, `URL`) with defanged display (`[.]`), confidence %, and automatic `ioc.match` alerting on `Malicious` hits. |
| **MITRE ATT&CK Matrix** | `/attack-matrix` (`frontend/src/soc/Security.tsx`, `security.py`, `attack17.json`) | Non-Auditor | Offline Enterprise v17.1 tactic grid (`Mapped`, `Observed`, `Uncovered`, `All`) linking techniques directly to mapped rules, alerts, events, and incidents. |
| **Vulnerabilities** | `/vulnerabilities` (`frontend/src/soc/Security.tsx`, `security.py`) | Non-Auditor (Risk accepted/Assign: Manager+) | CVE asset exposure queue populated via `exposure.reported` events or manual entry, supporting dispositions, justifications, due dates, and NVD links. |
| **Deception** | `/deception`, `/deception/:id` (`frontend/src/soc/Queue.tsx`) | Non-Auditor | Filtered event view (`category=deception`) surfacing Cowrie honeypot imports, canary token triggers (`/api/canary/auth/<id>`), and deception webhooks. |
| **Phishing Analysis** | `/phishing` (`frontend/src/soc/Security.tsx`, `security.py`) | Non-Auditor | Offline static `.eml` / raw message analyzer checking From/Reply-To, SPF/DKIM/DMARC, defanged URLs (`hxxp://`), urgency keywords, and attachment SHA-256 digests. |

### Response, Administration & Backend Engine

| Component | Route / File | Role Access | Purpose & Usage |
|---|---|---|---|
| **Response Playbooks** | `/playbooks` (`frontend/src/soc/Operations.tsx`, `operations.py`) | Tier 2+ (request), 2nd Manager/Admin (approve) | Scoped dry-run simulator requiring target match against an open incident alert and two-person approval in operational mode. |
| **Reports** | `/reports` (`frontend/src/soc/Operations.tsx`, `reports.py`) | All (Auditor scoped to 5 types) | PDF (ReportLab <=750 rows), formula-safe CSV, and JSON (<=2,000 rows) exports across 10 datasets plus per-incident PDFs. |
| **Support Intake** | `/tickets` (`frontend/src/soc/Operations.tsx`, `operations.py`) | Tier 1+ | Reviews public `HD-<id>` submissions and escalates them into `Medium` (`P3`) incidents (`PATCH /api/v1/tickets/<id>`). |
| **Data Sources & Quarantine** | `/sources` (`frontend/src/soc/Admin.tsx`, `telemetry.py`) | Non-Auditor (view), Admin (keys), Manager+ (quarantine) | Enrolls sources, issues/rotates/revokes single-display `X-Source-Key` secrets, and displays rejected payload reasons in **Recent quarantine**. |
| **Detection Rules** | `/rules` (`frontend/src/soc/Admin.tsx`, `telemetry.py`, `engine.py`) | Non-Auditor (view/test), Admin (edit) | Tunes thresholds, windows, severities, and enabled states for all 14 rules with immutable `rule_revisions` snapshots and historical window testing. |
| **Audit Logs & System Health** | `/audit`, `/health` (`frontend/src/soc/Queue.tsx`, `Operations.tsx`, `maintenance.py`) | Manager/Admin (both), Auditor (`audit` only) | Immutable HTTP mutation/export log (`audit_log`) and DB/quarantine/change-cursor/Redis queue diagnostics. |
| **Settings** | `/settings` (`frontend/src/soc/Admin.tsx`, `accounts.py`) | All (UI/MFA/sessions), Admin (users/requests) | Workspace theme/density, TOTP MFA setup, active session revocation, console access request approvals, 30-min invite/reset codes, and role/active user management. |
| **Endpoint Agent & Forwarders** | `agent/heimdall_agent.py`, `backend/scripts/cowrie_forwarder.py`, `backend/app/soc/maintenance.py` | Source Key / Server CLI | Outbound host heartbeat/file/process collector, Cowrie JSONL importer, `flask check-endpoints` offline detector, and `flask retention` unlinked-event pruner. |
