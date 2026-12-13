export interface PipelineStage {
  id: string;
  step: number;
  title: string;
  module: string;
  route: string;
  endpoint: string;
  roles: string;
  summary: string;
  internals: string;
  inputsOutputs: string;
}

export interface GuideStep {
  step: number;
  title: string;
  route: string;
  roles: string;
  action: string;
  howTo: string[];
  outcome: string;
  metricKey?: "sources" | "rules" | "events" | "alerts" | "incidents" | "endpoints";
}

export interface ComponentSpec {
  id: string;
  category:
    | "Public & Entry"
    | "Shell & Shared UI"
    | "Operations & Investigation"
    | "Intelligence & Security"
    | "Response & Administration"
    | "Collectors & Backend Engine";
  name: string;
  route: string;
  files: string;
  endpoints: string;
  roles: string;
  purpose: string;
  howItWorks: string;
  howToUse: string[];
}

export interface RuleSpec {
  action: string;
  title: string;
  threshold: number;
  window: number;
  severity: "Critical" | "High" | "Medium" | "Low" | "Info";
  technique: string | null;
  caveat: string;
}

export const PIPELINE_STAGES: PipelineStage[] = [
  {
    id: "enroll",
    step: 1,
    title: "Source Enrollment & Secret Issuance",
    module: "Data Sources",
    route: "/sources",
    endpoint: "POST /api/v1/sources · PATCH /api/v1/sources/<id>",
    roles: "Admin",
    summary:
      "Register each external telemetry producer (endpoint, webhook, deception, syslog, or firewall) and generate a single-display X-Source-Key.",
    internals:
      "Backend generates a 32-byte URL-safe token via secrets.token_urlsafe(32), stores only its SHA-256 hex digest in sources.secret, and records a change_log cursor row.",
    inputsOutputs:
      "Input: { name, kind } -> Output: { id, key } shown once. For kind='endpoint', name must match the Windows/Linux hostname sent in event.host.",
  },
  {
    id: "ingest",
    step: 2,
    title: "Authenticated Telemetry Collection",
    module: "Event Explorer & Collectors",
    route: "/events",
    endpoint: "POST /api/v1/ingest · POST /api/v1/events",
    roles: "X-Source-Key (ingest) · Admin, SOC Manager, Tier 2 Analyst (UI upload)",
    summary:
      "Accept bounded telemetry batches from live collectors (heimdall_agent.py, cowrie_forwarder.py, webhooks) or manual JSON, JSONL, and CSV uploads.",
    internals:
      "ingest() verifies X-Source-Key with a row lock (with_for_update), rate-limits at 120 req/min, and caps batches at BATCH_SIZE (default 500, max 2000). UI uploads route through internal source @manual.",
    inputsOutputs:
      "Input: JSON array or file (.json, .jsonl, .csv) -> Output: { accepted, duplicates, rejected, alerts }.",
  },
  {
    id: "normalize",
    step: 3,
    title: "Normalization, Redaction & Quarantine",
    module: "Ingestion Engine & Quarantine",
    route: "/sources",
    endpoint: "GET /api/v1/quarantine",
    roles: "SOC Manager, Admin (quarantine view)",
    summary:
      "Validate schema, convert timestamps to naive UTC, redact secret-like tokens, drop duplicates, and isolate malformed rows into quarantine.",
    internals:
      "normalize() enforces a 32 KB JSON limit, allowlists metadata keys, replaces password/secret/token/bearer patterns with [redacted], computes a SHA-256 fingerprint over source_id|provenance|event_id, and routes invalid records to Reject (quarantine).",
    inputsOutputs:
      "Accepted observations enter events in observed-time order; duplicates increment source counters without re-inserting; invalid payloads log only a reason and digest.",
  },
  {
    id: "enrich",
    step: 4,
    title: "Local IOC Enrichment & Exposure Extraction",
    module: "Threat Intelligence & Vulnerabilities",
    route: "/intelligence",
    endpoint: "GET/POST /api/v1/intelligence · GET/POST /api/v1/vulnerabilities",
    roles: "All analysts (read) · Admin, SOC Manager, Tier 2 Analyst (write)",
    summary:
      "Match incoming src, dst, and indicator fields against non-expired local indicators and automatically extract CVE exposures from vulnerability events.",
    internals:
      "enrich() queries Indicator rows in one batch, updates last_seen, attaches details.match on Malicious hits, and creates Exposure rows in exposures whenever action == 'exposure.reported' carries a valid CVE/LAB identifier.",
    inputsOutputs:
      "Output: Malicious IOC hits emit an ioc.match alert alongside the primary rule; exposure events populate the Vulnerabilities queue with status 'Potential'.",
  },
  {
    id: "correlate",
    step: 5,
    title: "Sliding-Window Correlation & MITRE Mapping",
    module: "Detection Rules & Alert Engine",
    route: "/rules",
    endpoint: "GET/PATCH /api/v1/rules · GET /api/v1/rules/<action>",
    roles: "All analysts (read) · Admin (tune thresholds/windows)",
    summary:
      "Group unlinked observations by (source_id, action, entity) within the configured time window and create or extend an active alert once threshold is met.",
    internals:
      "evaluate() merges matching observations into an open alert for the same rule version or creates a new Alert with a frozen JSON snapshot of the rule config, writes alert_events links, and logs a Detection activity entry.",
    inputsOutputs:
      "Rule changes create immutable Revision rows so older alerts preserve the exact version, threshold, window, and ATT&CK technique that triggered them.",
  },
  {
    id: "triage",
    step: 6,
    title: "Alert Triage & Threat Hunting Findings",
    module: "Alert Center & Threat Hunting",
    route: "/alerts",
    endpoint: "GET/PATCH /api/v1/alerts · POST /api/v1/events/<id>/finding",
    roles: "Tier 1+ (status/notes) · SOC Manager/Admin (assign) · Tier 2+ (findings)",
    summary:
      "Investigate firing evidence, pivot across hosts/IPs/users, acknowledge or assign alerts, or promote suspicious events directly during hunting.",
    internals:
      "PATCH /api/v1/alerts updates status (recording first acknowledgement timestamp for MTTA), assignee, and analyst notes. POST /api/v1/events/<id>/finding links a single event to an analyst.finding alert.",
    inputsOutputs:
      "Supports bulk selection in Alert Center, URL-persisted filters, browser-local Saved Views, and 200-event drawer inspection.",
  },
  {
    id: "incident",
    step: 7,
    title: "Incident Case Management & AI Analyst Brief",
    module: "Incidents & Investigations",
    route: "/incidents",
    endpoint: "POST /api/v1/alerts/<id>/escalate · GET/PATCH /api/v1/incidents/<id> · POST /api/v1/incidents/<id>/brief",
    roles: "Tier 1+ (escalate) · Tier 2/Manager/Admin (investigate, attach, brief) · Manager/Admin (merge)",
    summary:
      "Escalate alerts into structured cases spanning 7 response stages with SHA-256 hashed text evidence, timelines, checklists, and evidence-gap review.",
    internals:
      "Case transitions enforce one stage at a time (New -> Triaged -> Investigating -> Containment -> Remediation -> Recovery -> Closed). Evidence uploads store UTF-8 bytes and SHA-256 digests. /brief computes grounded facts, flags missing attachments/notes, and optionally ranks allowlisted steps via loopback Ollama.",
    inputsOutputs:
      "Closure requires 'Evidence reviewed' checked, zero Pending playbook requests, and a written resolution summary.",
  },
  {
    id: "playbook",
    step: 8,
    title: "Two-Person Response Playbook Approval",
    module: "Response Playbooks",
    route: "/playbooks",
    endpoint: "GET/POST /api/v1/playbooks · PATCH /api/v1/playbooks/<id>",
    roles: "Tier 2+ (request) · Separate SOC Manager/Admin (approve or reject)",
    summary:
      "Propose a category-mapped containment check for an observed alert entity on an open incident and require a different reviewer to approve the dry run.",
    internals:
      "POST creates a Pending Execution row locked to an observed entity. PATCH enforces reviewed_by != requested_by in operational mode, atomically transitions Pending -> Simulated or Rejected, and appends an audit trail without sending host commands.",
    inputsOutputs:
      "Simulated executions log checklist recommendations directly onto the linked incident timeline.",
  },
  {
    id: "report",
    step: 9,
    title: "Closure, Exports, Live Updates & Audit",
    module: "Reports, Notifications & Audit Logs",
    route: "/reports",
    endpoint: "GET /api/v1/reports/<kind>?format=pdf|csv|json · GET /api/v1/updates · GET /api/v1/audit",
    roles: "All authenticated (reports scoped for Auditor) · Manager/Admin/Auditor (audit)",
    summary:
      "Export full incident PDFs or filtered JSON/CSV/PDF reports, receive real-time SSE cache invalidations, and verify every mutation in immutable audit logs.",
    internals:
      "ReportLab renders PDFs (up to 750 rows), CSV protects spreadsheet cells against formula injection, /updates streams only change_log cursor integers over SSE, and Flask after_request writes AuditLog rows for every write, download, or report request.",
    inputsOutputs:
      "Downloads include environment header (OPERATIONS vs DEMO), UTC generation timestamp, analyst username, and linked event/alert IDs.",
  },
];

export const GUIDE_STEPS: GuideStep[] = [
  {
    step: 1,
    title: "Sign in, set preferences, and enable TOTP MFA",
    route: "/settings",
    roles: "All authenticated roles",
    action: "Open Settings",
    howTo: [
      "Sign in at /login using your username or email and password.",
      "Open Settings to pick your theme (dark, light, contrast, system) and table density (compact or comfortable).",
      "Click the profile avatar in the top-right header to switch timestamps between UTC and Local time.",
      "Under Authentication, click Set up authenticator, store the Base32 secret in your TOTP app, and verify a 6-digit code. Review and revoke stale sessions below it.",
    ],
    outcome: "Your session is active with optional TOTP MFA and personalized UI preferences.",
  },
  {
    step: 2,
    title: "Enroll a telemetry source and save its API key",
    route: "/sources",
    roles: "Admin",
    metricKey: "sources",
    action: "Open Data Sources",
    howTo: [
      "Navigate to Data Sources from the Administration sidebar section.",
      "Enter a Source name (for endpoints, use the exact machine hostname) and select a kind: webhook, endpoint, deception, syslog, or firewall.",
      "Click Enroll source. Copy the generated X-Source-Key immediately—it is hashed with SHA-256 and shown only once.",
      "Use Rotate or Revoke later to cycle compromised collector credentials, and inspect Recent quarantine for rejected payloads.",
    ],
    outcome: "An authenticated ingestion channel is ready to accept live events.",
  },
  {
    step: 3,
    title: "Ingest real security telemetry (UI, API, or Endpoint Agent)",
    route: "/events",
    roles: "Admin, SOC Manager, Tier 2 Analyst (UI) · Any enrolled key (API)",
    metricKey: "events",
    action: "Open Event Explorer",
    howTo: [
      "UI Upload: Open Event Explorer and click Import dataset to upload a .json, .jsonl, or .csv file (up to 500 records per batch).",
      "HTTP Ingestion: POST a JSON event or array to /api/v1/ingest with header X-Source-Key: <key>.",
      "Endpoint Agent: Set $env:HEIMDALL_SOURCE_KEY and run python agent/heimdall_agent.py --api <origin> --watch <folder> --process <name>.",
      "Honeypot Import: Run backend/scripts/cowrie_forwarder.py <cowrie.json> --api <origin> with a deception source key.",
    ],
    outcome: "Normalized UTC events appear in Event Explorer and feed the detection engine.",
  },
  {
    step: 4,
    title: "Tune detection rules and test historical windows",
    route: "/rules",
    roles: "All (view/test) · Admin (edit)",
    metricKey: "rules",
    action: "Open Detection Rules",
    howTo: [
      "Open Detection Rules to inspect all 14 built-in correlation rules, their thresholds, sliding windows, severities, and benign caveats.",
      "Expand any rule and click Test historical windows to simulate how current thresholds match stored events without creating duplicate alerts.",
      "As Admin, adjust Threshold (1–100), Seconds (1–86400), Severity, or Enabled status and click Save revision to record a new versioned snapshot.",
    ],
    outcome: "Rules correlate matching telemetry using versioned thresholds.",
  },
  {
    step: 5,
    title: "Triage alerts, hunt events, and record manual findings",
    route: "/alerts",
    roles: "Tier 1+ (triage/escalate) · Tier 2+ (hunt findings) · SOC Manager+ (assign)",
    metricKey: "alerts",
    action: "Open Alert Center",
    howTo: [
      "In Alert Center, filter by severity, status, time range, or MITRE technique, save frequent filters with Save view, or customize visible columns.",
      "Click AL-<id> to open the slide-over drawer: inspect 'Why this alert fired', supporting events, local IOC matches, and activity history.",
      "Update status (Acknowledged, Investigating, False positive), add analyst notes, or bulk-select unescalated alerts to assign or acknowledge.",
      "In Event Explorer or Threat Hunting, open any event EV-<id> and submit 'Record finding' to promote an un-alerted observation into an alert.",
    ],
    outcome: "Confirmed alerts are triaged, assigned, or escalated into incidents.",
  },
  {
    step: 6,
    title: "Escalate to an incident, attach evidence, and review gaps",
    route: "/incidents",
    roles: "Tier 1+ (create) · Tier 2/Manager/Admin (investigate)",
    metricKey: "incidents",
    action: "Open Incidents",
    howTo: [
      "Click Create incident from an Alert drawer (or escalate a Support ticket from Support Intake).",
      "Inside /incidents/<id>, review the 7-stage progress bar, Evidence relationships tree, and Timeline tab.",
      "Check items in Investigation checklist ('Evidence reviewed', 'Scope confirmed', 'Recovery verified') as work progresses.",
      "Under Evidence, upload .txt, .log, .csv, or .json artifacts (stored with SHA-256 checksums). Click Review evidence gaps to generate the AI Analyst summary.",
    ],
    outcome: "All alerts, events, attachments, and decisions are linked under one case ID.",
  },
  {
    step: 7,
    title: "Request and approve a response playbook simulation",
    route: "/playbooks",
    roles: "Tier 2+ (request) · Separate SOC Manager/Admin (approve)",
    action: "Open Response Playbooks",
    howTo: [
      "From an incident's Response actions tab, click Review simulated response requests (or open Playbooks with ?incident_id=<id>).",
      "Select an observed entity target and click Request simulation.",
      "A second SOC Manager or Admin signs in, reviews the Pending request, confirms the target, and clicks Approve simulation or Reject.",
    ],
    outcome: "The decision and checklist recommendation are logged to the case history without altering endpoints.",
  },
  {
    step: 8,
    title: "Monitor endpoints, IOCs, ATT&CK coverage, CVEs, and phishing",
    route: "/endpoints",
    roles: "All analysts (read) · Tier 2+ (add IOCs/CVEs/mail)",
    metricKey: "endpoints",
    action: "Open Endpoints",
    howTo: [
      "Endpoints: Check Online/Stale/Offline heartbeat status, host CPU/RAM/disk telemetry, and pivot directly to Telemetry, Detections, or Exposures.",
      "Threat Intelligence: Search indicators or record IP, Domain, Email, SHA-256, or URL IOCs with source attribution and confidence %.",
      "MITRE ATT&CK: Filter Mapped, Observed, or Uncovered techniques across v17.1 tactics and pivot to matching rules or alerts.",
      "Vulnerabilities & Phishing Analysis: Track CVE dispositions and paste/upload raw .eml emails for static header, link, and attachment SHA-256 analysis.",
    ],
    outcome: "Security context across endpoints, indicators, CVEs, and mail flows into one correlation engine.",
  },
  {
    step: 9,
    title: "Close incidents, export reports, and govern users & tickets",
    route: "/reports",
    roles: "Tier 2+ (close) · All (reports) · Admin (access governance)",
    action: "Open Reports",
    howTo: [
      "Advance an incident stage-by-stage to Recovery, ensure 'Evidence reviewed' is checked and no playbooks are Pending, then click Move to Closed and enter a resolution summary.",
      "Click Download PDF on the incident page, or open Reports to export PDF, CSV, or JSON across any time window.",
      "Admins review pending sign-up requests in Settings -> Console access requests, issue 30-minute invite/reset codes, and inspect Audit Logs and System Health.",
    ],
    outcome: "Full auditability from initial observation to exported executive and incident reports.",
  },
];

export const RULES_SPEC: RuleSpec[] = [
  {
    action: "auth.failure",
    title: "Repeated sign-in failures",
    threshold: 5,
    window: 300,
    severity: "High",
    technique: "T1110.001",
    caveat: "Expired credentials or a stale service password",
  },
  {
    action: "mail.suspicious",
    title: "Suspicious email link",
    threshold: 1,
    window: 300,
    severity: "High",
    technique: "T1566.002",
    caveat: "Legitimate marketing or delegated reply handling",
  },
  {
    action: "file.encrypted",
    title: "Burst of file encryption",
    threshold: 4,
    window: 300,
    severity: "Critical",
    technique: "T1486",
    caveat: "Approved encryption or backup",
  },
  {
    action: "deception.touch",
    title: "Deception sensor interaction",
    threshold: 1,
    window: 300,
    severity: "High",
    technique: null,
    caveat: "Authorized health check",
  },
  {
    action: "endpoint.offline",
    title: "Endpoint stopped reporting",
    threshold: 1,
    window: 300,
    severity: "Medium",
    technique: null,
    caveat: "Planned shutdown or maintenance",
  },
  {
    action: "exposure.reported",
    title: "Asset exposure reported",
    threshold: 1,
    window: 300,
    severity: "Medium",
    technique: null,
    caveat: "Verify installed version and scanner scope",
  },
  {
    action: "privilege.changed",
    title: "Privilege change flagged",
    threshold: 1,
    window: 300,
    severity: "High",
    technique: "T1098",
    caveat: "Approved account change",
  },
  {
    action: "account.anomaly",
    title: "Account activity flagged",
    threshold: 1,
    window: 300,
    severity: "Medium",
    technique: null,
    caveat: "Travel or shared workstation",
  },
  {
    action: "process.flagged",
    title: "Process flagged by sensor",
    threshold: 1,
    window: 300,
    severity: "Medium",
    technique: null,
    caveat: "Approved maintenance utility",
  },
  {
    action: "file.modified",
    title: "Rapid file changes",
    threshold: 10,
    window: 300,
    severity: "High",
    technique: null,
    caveat: "Batch processing",
  },
  {
    action: "network.unusual",
    title: "Outbound connection flagged",
    threshold: 1,
    window: 300,
    severity: "Medium",
    technique: null,
    caveat: "New approved integration",
  },
  {
    action: "monitor.disabled",
    title: "Security monitoring disabled",
    threshold: 1,
    window: 300,
    severity: "High",
    technique: null,
    caveat: "Planned upgrade",
  },
  {
    action: "ioc.match",
    title: "Local indicator match",
    threshold: 1,
    window: 300,
    severity: "High",
    technique: null,
    caveat: "Stale or reassigned indicator",
  },
  {
    action: "mail.review",
    title: "Email requires review",
    threshold: 1,
    window: 300,
    severity: "Medium",
    technique: null,
    caveat: "Legitimate urgent correspondence",
  },
];

export const COMPONENTS: ComponentSpec[] = [
  {
    id: "public-portal",
    category: "Public & Entry",
    name: "Public Site (Home, Platform, Architecture, Research, Team, Docs)",
    route: "/ · /platform · /architecture · /research · /team · /documentation · /demo-guide",
    files: "frontend/src/public/Public.tsx · content.ts · public.css",
    endpoints: "GET /api/v1/environment",
    roles: "Public (no authentication required)",
    purpose:
      "Landing site introducing HEIMDALL's architecture, 8 SOC capabilities, detection evaluation results, team contacts, and documentation.",
    howItWorks:
      "Renders static capability explorers, an interactive 3-column SVG/button system flow with 13 modal dialogs, lightbox preview captures, and a responsive mobile drawer.",
    howToUse: [
      "Use the top navigation bar to switch between Platform, Architecture, Research, Team, and Documentation.",
      "On Platform, select any of the 8 capabilities to view its feature checklist, preview screenshot, and documentation link.",
      "On Architecture, click any of the 13 pipeline nodes to open its technical dialog.",
      "Click Access Console to sign in or Explore Walkthrough to inspect full workflows.",
    ],
  },
  {
    id: "walkthrough",
    category: "Public & Entry",
    name: "Application Walkthrough",
    route: "/walkthrough (aliases: /live-demo, /demo, /preview)",
    files: "frontend/src/Walkthrough.tsx · frontend/src/walkthroughData.ts",
    endpoints: "When signed in: GET /api/v1/overview · /sources · /rules",
    roles: "Public + All authenticated roles",
    purpose:
      "Demonstrates the real HEIMDALL pipeline, step-by-step usage, every module in detail, RBAC matrix, and live readiness counts without mock data.",
    howItWorks:
      "Adapts to public or authenticated context. In the SOC console it reads live counts from the database; publicly it stays completely decoupled from API mutations and stores zero fake alerts.",
    howToUse: [
      "Use the How It Works tab to inspect all 9 pipeline stages and the 14 real detection rules.",
      "Follow Step-by-Step Guide to execute an investigation from source enrollment through PDF export.",
      "Search All Components to inspect file paths, endpoints, permissions, and usage steps for any module.",
    ],
  },
  {
    id: "login-access",
    category: "Public & Entry",
    name: "Login, MFA Challenge, Access Request & Activation",
    route: "/login",
    files: "frontend/src/App.tsx · backend/app/api/auth.py · backend/app/soc/accounts.py",
    endpoints:
      "POST /api/v1/auth/login · /auth/login/mfa · /access-requests · /accept",
    roles: "Public",
    purpose:
      "Handles invitation-only account onboarding, password authentication, TOTP second-factor verification, and password resets.",
    howItWorks:
      "Public registration (/auth/register) is disabled (403). New users submit an email via Request console access (202 status-private), receive a 30-minute single-use code approved by an Admin, and activate with a 12–72 byte bcrypt-hashed password. Successful logins issue a 60-minute JWT tracked in user_sessions (max 5 active sessions).",
    howToUse: [
      "Sign in with username or email and password; if TOTP is enabled, enter the 6-digit authenticator code on the second prompt.",
      "To request access, click Request console access and submit your work email.",
      "Once an Admin shares a single-use code, click Use an invitation or reset code, supply the code, optional username, and new 12–72 byte password.",
    ],
  },
  {
    id: "support-portal",
    category: "Public & Entry",
    name: "Public Security Support Portal",
    route: "/support",
    files: "frontend/src/soc/Operations.tsx (Support) · backend/app/soc/operations.py",
    endpoints: "POST /api/v1/support/tickets · POST /api/v1/support/track",
    roles: "Public (disabled in Demo Lab mode)",
    purpose:
      "Lets external reporters submit security concerns without an account and track resolution privately using a receipt token.",
    howItWorks:
      "Creates a Ticket record and returns an HD-<id> reference plus a 32-byte tracking secret (stored as a SHA-256 digest). Tracking returns only Submitted, Escalated, or Resolved.",
    howToUse: [
      "Open /support, enter contact email, subject, category (Email, Account, Endpoint, Other), and description, then click Submit report.",
      "Save both the HD-<id> reference and the one-time tracking code using the Copy button.",
      "Click Track a report anytime to check ticket status with your reference and code.",
    ],
  },
  {
    id: "shell-sidebar",
    category: "Shell & Shared UI",
    name: "SOC Shell, Sidebar & Topbar",
    route: "All authenticated routes",
    files: "frontend/src/App.tsx (Shell, SOCSidebar, SOCTopbar)",
    endpoints: "GET /api/v1/auth/me · POST /api/v1/auth/logout",
    roles: "All authenticated roles (menu filtered dynamically by role)",
    purpose:
      "Persistent console layout providing role-scoped navigation, environment indicator, timezone controls, and session termination.",
    howItWorks:
      "Auditors see only Incidents, Reports, Walkthrough, Audit Logs, and Settings; Audit Logs and System Health require SOC Manager or Admin; Demo Lab appears only when DEMO=True. Sidebar collapse state and UTC/Local timezone persist in localStorage.",
    howToUse: [
      "Click the top-left panel icon to collapse or expand the desktop navigation rail.",
      "Click your 2-letter avatar button at the top right to switch between UTC and Local timestamps, open Settings, or Sign out (revokes current JWT).",
    ],
  },
  {
    id: "command-palette",
    category: "Shell & Shared UI",
    name: "Global Command Palette",
    route: "Shortcut: Ctrl+K / Cmd+K",
    files: "frontend/src/App.tsx (CommandPalette)",
    endpoints: "Client-side navigation + query routing",
    roles: "All authenticated roles",
    purpose:
      "Keyboard-first launcher to jump to any permitted workspace page or search records by entity or ID prefix.",
    howItWorks:
      "Typing INC-12 routes to /incidents?id=12, AL-5 routes to /alerts?id=5, EV-9 routes to /events?id=9, and arbitrary text routes to /events?q=<term> (or /incidents for Auditors).",
    howToUse: [
      "Press Ctrl+K (or Cmd+K on macOS) or click the topbar search button.",
      "Type a page name and click it, or type a query like INC-4, AL-12, 192.0.2.10, and press Enter.",
    ],
  },
  {
    id: "notifications-sse",
    category: "Shell & Shared UI",
    name: "Notification Center & Live SSE Stream",
    route: "/notifications (header bell + status indicator)",
    files: "frontend/src/soc/Operations.tsx (NotificationCenter, Intake) · backend/app/soc/operations.py",
    endpoints: "GET /api/v1/updates (SSE) · GET/POST /api/v1/notifications",
    roles: "All authenticated except Auditor",
    purpose:
      "Real-time workspace synchronization and personal unread activity feed covering detections, assignments, escalations, and approvals.",
    howItWorks:
      "/api/v1/updates streams only change_log integer cursor IDs over text/event-stream (no telemetry or PII on the wire) and invalidates TanStack Query caches automatically, falling back to 45s polling with exponential backoff if offline. Read progress is persisted per user in receipts.",
    howToUse: [
      "Check the header bell badge for unread activity and click it to open /notifications.",
      "Click any notification's AL-<id> or INC-<id> link to jump straight to that record, or click Mark all read.",
    ],
  },
  {
    id: "shared-primitives",
    category: "Shell & Shared UI",
    name: "Shared UI Primitives & API Client",
    route: "Internal library",
    files: "frontend/src/soc/client.ts · components.tsx · shared.ts",
    endpoints: "Wraps all /api/v1/* calls",
    roles: "All console views",
    purpose:
      "Provides unified bearer auth headers, automatic 401 sign-out, file blob downloads, native modal/drawer dialogs, entity pivots, and copy buttons.",
    howItWorks:
      "api() attaches Authorization: Bearer <token> from sessionStorage. useAction() prevents double submissions with a pending ref, invalidates queries on writes, and formats errors into accessible role='alert' banners. Dialog uses native <dialog>.showModal().",
    howToUse: [
      "Click any monospace IP, host, user, or indicator rendered with Pivot to jump directly to /events filtered by that exact field.",
      "Click any copyable value (hash, secret key, tracking code) to copy it to your clipboard.",
    ],
  },
  {
    id: "overview",
    category: "Operations & Investigation",
    name: "Operations Overview",
    route: "/overview",
    files: "frontend/src/soc/Overview.tsx · backend/app/soc/telemetry.py (overview)",
    endpoints: "GET /api/v1/overview?hours=<1|24|168|720|87600> · GET /api/v1/sources",
    roles: "Admin, SOC Manager, Tier 2 Analyst, Tier 1 Analyst",
    purpose:
      "Real-time operational command center summarizing active incidents, critical alerts, endpoint health, event volume, and MTTA/MTTR metrics.",
    howItWorks:
      "Aggregates PostgreSQL/SQLite counts over the selected UTC window into 24 equal time buckets, computes severity distributions, ranks top triggered rules, and calculates mean acknowledgement and resolution durations.",
    howToUse: [
      "Select a time range (Last Hour to Last 10 Years) in the top-right dropdown.",
      "Click any of the 4 KPI cards, chart time bars, donut slices, or ranked rules to drill straight into filtered Alerts, Incidents, Events, or Endpoints.",
      "Expand 'Queue, sources and handling times' at the bottom for unassigned urgent alerts, source status, and rejected event counts.",
    ],
  },
  {
    id: "alerts",
    category: "Operations & Investigation",
    name: "Alert Center & Slide-Over Drawer",
    route: "/alerts · /alerts/:id",
    files: "frontend/src/soc/Queue.tsx · backend/app/soc/investigation.py",
    endpoints: "GET/PATCH /api/v1/alerts · GET /api/v1/alerts/<id> · POST /api/v1/alerts/<id>/escalate",
    roles: "Tier 1+ (view/triage/note/escalate) · SOC Manager/Admin (assign)",
    purpose:
      "Prioritized detection queue showing why each rule fired, linked evidence events, local IOC matches, and one-click incident escalation.",
    howItWorks:
      "Queries Alert rows with server-side filtering, sorting, and pagination. Opening AL-<id> fetches up to 200 supporting events, related alerts for the same entity, and the frozen rule JSON snapshot.",
    howToUse: [
      "Filter by field, severity, status, hours, or MITRE technique, and use Save view to store recurring filter combinations in localStorage.",
      "Use row checkboxes to bulk-Acknowledge or assign multiple alerts at once.",
      "Click an AL-<id> link to open the drawer, verify the rule threshold and benign caveat, add a note, or click Create incident.",
    ],
  },
  {
    id: "incidents-case",
    category: "Operations & Investigation",
    name: "Incidents Queue & Full Case Workspace",
    route: "/incidents · /incidents/:id",
    files: "frontend/src/soc/Queue.tsx · Case.tsx · backend/app/soc/investigation.py",
    endpoints: "GET /api/v1/incidents · GET/PATCH /api/v1/incidents/<id> · POST /evidence · GET /evidence/<id>",
    roles: "All (view) · Tier 2/Manager/Admin (investigate/attach/close) · Manager/Admin (assign/merge)",
    purpose:
      "End-to-end case workspace preserving evidence custody, hierarchical event links, 7 lifecycle stages, checklist verification, and PDF reporting.",
    howItWorks:
      "Enforces sequential stage progression (New -> Triaged -> Investigating -> Containment -> Remediation -> Recovery -> Closed), computes SHA-256 checksums for uploaded text/log/CSV/JSON evidence, and requires 'Evidence reviewed' plus zero Pending playbooks before closing.",
    howToUse: [
      "Open any INC-<id> row from Incidents or Overview.",
      "Work through the 10 tabs: Overview (tree & checklist), Timeline, Evidence (upload/download files), Affected assets, Related alerts, Threat intelligence, ATT&CK mapping, Response actions, Analyst notes, and Activity history.",
      "Use Move to <stage> to advance, Download PDF for a formal case export, or Reopen with a written reason if post-closure review is needed.",
    ],
  },
  {
    id: "investigations-brief",
    category: "Operations & Investigation",
    name: "Investigations Split View & AI Analyst Brief",
    route: "/investigations",
    files: "frontend/src/soc/Investigations.tsx · Operations.tsx (Brief) · operations.py (brief)",
    endpoints: "GET /api/v1/incidents?active=1 · POST /api/v1/incidents/<id>/brief",
    roles: "All non-Auditor roles (brief requires Tier 2+)",
    purpose:
      "Side-by-side active incident workspace paired with a grounded fact-and-gap summarizer.",
    howItWorks:
      "Lists open incidents on the left and displays detections, evidence, and the AI Analyst panel on the right. /brief extracts factual IDs/counts from DB records, detects missing attachments or notes, and builds defensive next steps—optionally ranked by a local Ollama model (SOC_OLLAMA_MODEL) without leaking raw logs.",
    howToUse: [
      "Open Investigations and click any active INC-<id> in the left column.",
      "Click Review evidence gaps to inspect Observed facts, Unknown caveats, missing documentation gaps, and Recommended steps.",
      "Click Open case to switch into the full 10-tab incident view.",
    ],
  },
  {
    id: "event-explorer",
    category: "Operations & Investigation",
    name: "Event Explorer & Dataset Importer",
    route: "/events · /events/:id",
    files: "frontend/src/soc/Queue.tsx · backend/app/soc/telemetry.py",
    endpoints: "GET /api/v1/events · GET /api/v1/events/<id> · POST /api/v1/events",
    roles: "All non-Auditor roles (import & raw view require Tier 2+)",
    purpose:
      "Searchable, sortable normalized telemetry ledger with CSV/JSON/JSONL batch ingestion and redacted raw payload inspection.",
    howItWorks:
      "Redacts raw JSON for Tier 1/Auditor roles while letting Tier 2/Managers/Admins toggle between normalized and redacted raw records. Every field value in host, src, user, dst, and indicator acts as a Pivot link.",
    howToUse: [
      "Click Import dataset to upload .csv, .json, or .jsonl event files directly into the correlation pipeline.",
      "Filter by All fields, specific columns, severity, UTC range, or hours, toggle visible columns via Columns, or export filtered rows as CSV/JSON.",
      "Click EV-<id> to inspect full metadata, toggle raw JSON, or record a manual analyst finding.",
    ],
  },
  {
    id: "threat-hunting",
    category: "Operations & Investigation",
    name: "Threat Hunting Workspace",
    route: "/hunting · /hunting/:id",
    files: "frontend/src/soc/Queue.tsx · backend/app/soc/hunt.py",
    endpoints: "GET /api/v1/events · POST /api/v1/events/<id>/finding",
    roles: "Tier 2 Analyst, SOC Manager, Admin (read-only search for Tier 1)",
    purpose:
      "Proactive hypothesis-driven event search allowing analysts to convert suspicious raw observations into tracked findings.",
    howItWorks:
      "Shares the high-speed filter engine of Event Explorer. Submitting Record finding inside an event drawer creates an Alert with action='analyst.finding', links the event, logs the analyst's reasoning, and optionally attaches it directly to an existing open incident.",
    howToUse: [
      "Filter /hunting by action, host, src, process, user, or keyword.",
      "Open a suspicious EV-<id> drawer, enter a written reason explaining why it warrants review (and an optional incident ID), and click Record finding.",
    ],
  },
  {
    id: "endpoints",
    category: "Intelligence & Security",
    name: "Endpoints Inventory",
    route: "/endpoints · /endpoints/:id",
    files: "frontend/src/soc/Security.tsx (Endpoints) · backend/app/soc/telemetry.py",
    endpoints: "GET /api/v1/sources (filtered to kind='endpoint')",
    roles: "All non-Auditor roles",
    purpose:
      "Tracks enrolled endpoint collectors, heartbeat freshness, host metrics (OS, CPU, RAM, disk, agent version), and linked incidents.",
    howItWorks:
      "Computes live status from last_seen: Online (<90s), Stale (90–300s), Offline (>=300s), Waiting (never seen), or Revoked. Heartbeat events update source.details automatically.",
    howToUse: [
      "First enroll an endpoint in Data Sources using the exact machine hostname, then run heimdall_agent.py.",
      "Click an endpoint row to open its slide-over drawer with host resource metrics, recent telemetry, and linked incidents, or click Telemetry/Detections/Exposures pivots.",
    ],
  },
  {
    id: "threat-intel",
    category: "Intelligence & Security",
    name: "Threat Intelligence (Local IOC Repository)",
    route: "/intelligence",
    files: "frontend/src/soc/Security.tsx (Intel) · backend/app/soc/security.py",
    endpoints: "GET /api/v1/intelligence · POST /api/v1/intelligence",
    roles: "All non-Auditor roles (add requires Tier 2+)",
    purpose:
      "Maintains locally attributed IOCs (IP, Domain, Email, SHA-256, URL) that automatically enrich and alert on matching incoming events.",
    howItWorks:
      "Validates syntax per indicator type (IPv4/IPv6, URL scheme/host, SHA-256 hex, domain, email), renders values defanged ([.]), and matches exact values during ingestion to generate ioc.match alerts when classification is Malicious.",
    howToUse: [
      "Search existing indicators by substring, or expand 'Record an indicator' to save a new IOC with type, attribution source, classification, and confidence %.",
      "Click Events -> on any indicator to search all matching telemetry.",
    ],
  },
  {
    id: "attack-matrix",
    category: "Intelligence & Security",
    name: "MITRE ATT&CK Matrix (Enterprise v17.1)",
    route: "/attack-matrix",
    files: "frontend/src/soc/Security.tsx (Matrix) · backend/app/soc/attack17.json",
    endpoints: "GET /api/v1/attack-matrix",
    roles: "All non-Auditor roles",
    purpose:
      "Maps detection rules and observed alerts against an offline MITRE ATT&CK Enterprise v17.1 index grouped by tactic.",
    howItWorks:
      "Joins attack17.json technique definitions with active enabled rule mappings and live Alert counts by Alert.rule['technique'].",
    howToUse: [
      "Use the scope dropdown (Mapped, Observed, Uncovered, All) and search bar to evaluate detection coverage.",
      "Click any technique card to open its drawer, inspect mapped rules, and jump directly to matching Alerts, Events, Incidents, or the official MITRE page.",
    ],
  },
  {
    id: "vulnerabilities",
    category: "Intelligence & Security",
    name: "Vulnerabilities & Asset Exposure Tracker",
    route: "/vulnerabilities",
    files: "frontend/src/soc/Security.tsx (Vulnerabilities) · backend/app/soc/security.py",
    endpoints: "GET/POST /api/v1/vulnerabilities · PATCH /api/v1/vulnerabilities/<id>",
    roles: "All non-Auditor roles (Risk accepted & Assign require SOC Manager+)",
    purpose:
      "Tracks software CVE exposures reported by scanners or manually recorded per host through remediation or risk acceptance.",
    howItWorks:
      "Manual CVE submissions run through the real telemetry pipeline as exposure.reported events under @scan-import, automatically creating Exposure rows linked to EV-<id> and firing an alert.",
    howToUse: [
      "Submit host, software, version, CVE ID (CVE-YYYY-NNNN+), and source in the top form to record a new exposure.",
      "Expand any exposure row to check NVD links, assign an owner, set a due date, pick a disposition (Potential, Confirmed, Remediated, False positive, Risk accepted), and provide a written justification.",
    ],
  },
  {
    id: "deception",
    category: "Intelligence & Security",
    name: "Deception Telemetry View",
    route: "/deception · /deception/:id",
    files: "frontend/src/soc/Queue.tsx (kind='deception')",
    endpoints: "GET /api/v1/events?category=deception · POST /api/canary/auth/<token_id>",
    roles: "All non-Auditor roles",
    purpose:
      "Dedicated view of decoy, Cowrie honeypot, and canary interactions isolated from noisy general logs.",
    howItWorks:
      "Filters Event Explorer automatically to category=deception, surfacing events generated by cowrie_forwarder.py, canary decoy triggers, or deception-keyed sources.",
    howToUse: [
      "Open Deception to review decoy hits, pivot on attacker source IPs, and verify whether interactions were authorized tests or intrusion activity.",
    ],
  },
  {
    id: "phishing",
    category: "Intelligence & Security",
    name: "Static Phishing Analysis",
    route: "/phishing",
    files: "frontend/src/soc/Security.tsx (Phishing) · backend/app/soc/security.py (inspect_mail)",
    endpoints: "POST /api/v1/phishing",
    roles: "All non-Auditor roles",
    purpose:
      "Performs safe, offline static inspection of suspicious emails (.eml files or pasted raw headers/body) without external lookups or execution.",
    howItWorks:
      "Parses From vs Reply-To alignment, Authentication-Results (SPF/DKIM/DMARC), MIME attachment SHA-256 hashes, defanged URLs (hxxp://), and urgency/credential phrasing. Logs the result into @mail and creates mail.suspicious or mail.review alerts when signals fire.",
    howToUse: [
      "Paste full email headers and body or upload a .eml file and click Inspect message.",
      "Review extracted alignment, defanged URLs, and attachment SHA-256 hashes, then click any generated AL-<id> link to investigate.",
    ],
  },
  {
    id: "playbooks",
    category: "Response & Administration",
    name: "SOAR Response Playbooks",
    route: "/playbooks",
    files: "frontend/src/soc/Operations.tsx (Playbooks) · backend/app/soc/operations.py",
    endpoints: "GET/POST /api/v1/playbooks · PATCH /api/v1/playbooks/<id>",
    roles: "Tier 2+ (request) · Separate SOC Manager/Admin (approve/reject)",
    purpose:
      "Auditable, two-person approval workflow for category-specific response dry runs.",
    howItWorks:
      "Prevents unverified or arbitrary containment commands: targets must match an observed alert entity on an open incident, and operational approvals reject self-approval (reviewed_by != requested_by). Approved actions transition Pending -> Simulated and log checklist steps on the case.",
    howToUse: [
      "From an open incident's Response actions tab, open Playbooks, select the target entity, and click Request simulation.",
      "Have another SOC Manager or Admin open Response Playbooks and click Approve simulation or Reject.",
    ],
  },
  {
    id: "reports",
    category: "Response & Administration",
    name: "Reports & Compliance Exports",
    route: "/reports",
    files: "frontend/src/soc/Operations.tsx (Reports) · backend/app/soc/reports.py",
    endpoints: "GET /api/v1/reports/<kind>?format=pdf|csv|json",
    roles: "All authenticated roles (Auditor scoped to summary/incidents/playbooks/rules/attack-matrix)",
    purpose:
      "Generates downloadable PDF, CSV, and JSON reports across operational summaries, incidents, alerts, events, endpoints, CVEs, IOCs, rules, and ATT&CK coverage.",
    howItWorks:
      "Caps exports at 750 rows for PDF (ReportLab) and 2,000 rows for CSV/JSON, escapes spreadsheet formula prefixes (=, +, -, @), and records every download in audit_log.",
    howToUse: [
      "Choose a reporting time window (1 to 87,600 hours), then click PDF, CSV, or JSON next to any dataset.",
      "For an individual case report with full timeline, checklist, and evidence hashes, click Download PDF inside /incidents/<id>.",
    ],
  },
  {
    id: "tickets-intake",
    category: "Response & Administration",
    name: "Support Intake Queue",
    route: "/tickets",
    files: "frontend/src/soc/Operations.tsx (Intake) · backend/app/soc/operations.py",
    endpoints: "GET /api/v1/tickets · PATCH /api/v1/tickets/<id>",
    roles: "Tier 1+ (view/escalate)",
    purpose:
      "Internal triage queue for user-submitted security concerns arriving from the public /support portal.",
    howItWorks:
      "Displays HD-<id> tickets with reporter email, category, and description. Clicking Create incident atomically escalates the ticket into a Medium/P3 Incident and updates public tracking status to Escalated (and Resolved once closed).",
    howToUse: [
      "Open Support Intake, expand an HD-<id> entry to read the submission, and click Create incident to begin investigation.",
    ],
  },
  {
    id: "sources-quarantine",
    category: "Response & Administration",
    name: "Data Sources & Quarantine",
    route: "/sources",
    files: "frontend/src/soc/Admin.tsx (Sources) · backend/app/soc/telemetry.py",
    endpoints: "GET/POST /api/v1/sources · PATCH /api/v1/sources/<id> · GET /api/v1/quarantine",
    roles: "All non-Auditor (view) · Admin (enroll/rotate/revoke) · SOC Manager+ (quarantine)",
    purpose:
      "Manages telemetry collector identities, secret key lifecycle, accepted/rejected counters, and rejected schema quarantine logs.",
    howItWorks:
      "Stores SHA-256 digests of source secrets; supports instant key rotation or revocation. Internal sources (@manual, @mail, @scan-import, @canary) are managed by the platform and cannot be revoked externally.",
    howToUse: [
      "Enter a name and source type, click Enroll source, and store the one-time key securely.",
      "Use Rotate to replace an aging key or Revoke to block a compromised collector, and check Recent quarantine if expected events are missing.",
    ],
  },
  {
    id: "detection-rules",
    category: "Response & Administration",
    name: "Detection Rules & Revision History",
    route: "/rules",
    files: "frontend/src/soc/Admin.tsx (Rules) · backend/app/soc/telemetry.py · engine.py",
    endpoints: "GET /api/v1/rules · GET /api/v1/rules/<action> · PATCH /api/v1/rules/<action>",
    roles: "All non-Auditor (view/test) · Admin (save revisions)",
    purpose:
      "Configures sliding-window correlation thresholds, window durations, severities, and enabled states with optimistic concurrency and full versioning.",
    howItWorks:
      "Edits require matching the current rule version (409 on conflict) and write a new JSON config row in rule_revisions. ioc.match enforces threshold=1.",
    howToUse: [
      "Expand any rule, adjust Threshold, Seconds, Severity, or Enabled, and click Save revision.",
      "Click Test historical windows to see how the rule evaluates against the last 1,000 events of that action.",
    ],
  },
  {
    id: "audit-health",
    category: "Response & Administration",
    name: "Audit Logs & System Health",
    route: "/audit · /health",
    files: "frontend/src/soc/Queue.tsx · Operations.tsx (Health) · backend/app/soc/maintenance.py",
    endpoints: "GET /api/v1/audit · GET /api/v1/health",
    roles: "SOC Manager, Admin (both) · Auditor (audit only)",
    purpose:
      "Provides forensic visibility into API mutations/exports and checks database, quarantine backlog, batch limits, and Redis/Celery broker status.",
    howItWorks:
      "Every POST/PUT/PATCH/DELETE and report/evidence download automatically logs user_id, method, endpoint (with canary token paths redacted), status code, and client IP into audit_log. /health probes the DB dialect and optional Redis queue depth.",
    howToUse: [
      "Open Audit Logs to review who triggered rule edits, exports, user role changes, or logins.",
      "Open System Health to verify database connectivity, change_log freshness, and Redis broker availability.",
    ],
  },
  {
    id: "settings-governance",
    category: "Response & Administration",
    name: "Settings, Access Requests & User Governance",
    route: "/settings",
    files: "frontend/src/soc/Admin.tsx (SettingsPage, AccessRequests)",
    endpoints:
      "GET/DELETE /api/v1/access-requests · POST /access-requests/<id>/approve · POST /grants · GET/PATCH /users · POST /auth/mfa/* · GET/DELETE /auth/sessions",
    roles: "All (preferences/MFA/sessions) · Admin (access requests, grants, users)",
    purpose:
      "Central workspace for personal UI/MFA/session security and administrator user lifecycle governance.",
    howItWorks:
      "Admins approve or deny access requests, issue 30-minute single-use invitation or password-reset codes, update roles, and deactivate accounts (which immediately revokes all active JWT sessions and grants).",
    howToUse: [
      "Change theme or density at the top, or configure TOTP MFA and revoke active sessions under Authentication.",
      "As Admin, review Console access requests, pick a role and click Approve, or issue direct codes in Access management.",
    ],
  },
  {
    id: "collectors-engine",
    category: "Collectors & Backend Engine",
    name: "Endpoint Agent, Cowrie Forwarder & Maintenance Sweeps",
    route: "CLI & Background Tasks",
    files: "agent/heimdall_agent.py · backend/scripts/cowrie_forwarder.py · backend/app/soc/maintenance.py",
    endpoints: "POST /api/v1/ingest · flask check-endpoints · flask retention",
    roles: "Endpoint/Deception source key · Server CLI / Celery Beat",
    purpose:
      "Outbound telemetry forwarders and scheduled operational hygiene tasks.",
    howItWorks:
      "heimdall_agent.py posts heartbeats (CPU/RAM/disk/OS), top-level directory modification alerts (--watch), and opt-in process observations (--process) over HTTPS/loopback with exponential retry. cowrie_forwarder.py batches Cowrie session connections into deception.touch events. maintenance.sweep() flags endpoints silent >5 minutes with endpoint.offline, and retention prunes unlinked events older than SOC_RETENTION_DAYS (default 90).",
    howToUse: [
      "Run agent/heimdall_agent.py --api <origin> with HEIMDALL_SOURCE_KEY set after enrolling the host in Data Sources.",
      "Run backend/scripts/cowrie_forwarder.py <logfile.json> --api <origin> to ingest Cowrie SSH/Telnet logs.",
      "Schedule or run flask --app run check-endpoints and flask --app run retention --apply on the backend host.",
    ],
  },
];

export const ROLE_MATRIX = [
  {
    capability: "View Overview, Events, Alerts, Endpoints, Intel, ATT&CK, CVEs, Phishing",
    Admin: "Yes",
    "SOC Manager": "Yes",
    "Tier 2 Analyst": "Yes",
    "Tier 1 Analyst": "Yes",
    Auditor: "Incidents only",
    "Demo Viewer": "Lab read-only",
  },
  {
    capability: "Triage Alerts, Add Notes, Escalate to Incident & Support Intake",
    Admin: "Yes",
    "SOC Manager": "Yes",
    "Tier 2 Analyst": "Yes",
    "Tier 1 Analyst": "Yes",
    Auditor: "No",
    "Demo Viewer": "No",
  },
  {
    capability: "Import Datasets, Record Findings, Add IOCs/CVEs, Advance/Close Incidents, Attach Evidence, AI Brief, Request Playbooks",
    Admin: "Yes",
    "SOC Manager": "Yes",
    "Tier 2 Analyst": "Yes",
    "Tier 1 Analyst": "No",
    Auditor: "No",
    "Demo Viewer": "No",
  },
  {
    capability: "Assign Analysts, Merge Incidents, Accept CVE Risk, View Quarantine & System Health",
    Admin: "Yes",
    "SOC Manager": "Yes",
    "Tier 2 Analyst": "No",
    "Tier 1 Analyst": "No",
    Auditor: "No",
    "Demo Viewer": "No",
  },
  {
    capability: "Approve / Reject Response Playbook Simulations",
    Admin: "Yes (2nd reviewer)",
    "SOC Manager": "Yes (2nd reviewer)",
    "Tier 2 Analyst": "No",
    "Tier 1 Analyst": "No",
    Auditor: "No",
    "Demo Viewer": "No",
  },
  {
    capability: "View Audit Logs",
    Admin: "Yes",
    "SOC Manager": "Yes",
    "Tier 2 Analyst": "No",
    "Tier 1 Analyst": "No",
    Auditor: "Yes",
    "Demo Viewer": "No",
  },
  {
    capability: "Enroll/Rotate/Revoke Sources, Edit Detection Rules, Approve Users & Roles",
    Admin: "Yes",
    "SOC Manager": "No",
    "Tier 2 Analyst": "No",
    "Tier 1 Analyst": "No",
    Auditor: "No",
    "Demo Viewer": "No",
  },
  {
    capability: "Export Reports (PDF / CSV / JSON)",
    Admin: "All 10 types",
    "SOC Manager": "All 10 types",
    "Tier 2 Analyst": "All 10 types",
    "Tier 1 Analyst": "All 10 types",
    Auditor: "5 compliance types",
    "Demo Viewer": "Lab read-only",
  },
];

export const INGEST_PAYLOAD_TEMPLATE = JSON.stringify(
  [
    {
      event_id: "evt-auth-1001",
      action: "auth.failure",
      severity: "High",
      host: "idp-gateway-01",
      user: "j.smith",
      src: "198.51.100.42",
      outcome: "failure",
      timestamp: "2026-12-13T17:00:00Z",
    },
  ],
  null,
  2,
);

export const CURL_INGEST_COMMAND = `curl -X POST https://api.heimdall.bond/api/v1/ingest \\
  -H "Content-Type: application/json" \\
  -H "X-Source-Key: <YOUR_SOURCE_KEY>" \\
  -d '[{"event_id":"evt-001","action":"deception.touch","severity":"High","host":"sensor-01","src":"198.51.100.42"}]'`;

export const AGENT_RUN_COMMAND = `$env:HEIMDALL_SOURCE_KEY = "<YOUR_ENDPOINT_SOURCE_KEY>"
python agent/heimdall_agent.py --api https://api.heimdall.bond --watch C:\\ApprovedFolder --process powershell.exe`;
