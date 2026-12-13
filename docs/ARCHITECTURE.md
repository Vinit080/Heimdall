# Architecture and data flows

The baseline used React/Vite, Axios, React Query, Zustand bearer storage and socket clients against a Flask factory, unversioned blueprints and SQLAlchemy. Optional Redis, a Celery entry point, a Kafka consumer, Cowrie, mail polling and an interactive Windows sensor were deployed together in Compose. Cases and threats lacked a durable evidence chain. Vercel rewrites and Render configuration were independent of the Nginx stack.

The new application is a modular monolith. React uses same-origin fetch and TanStack Query. Flask owns authorization, SQLAlchemy transactions and migrations. PostgreSQL is the target, with SQLite for development and an isolated academic lab. Redis backs shared limits and scheduled work in Compose. Event acceptance and correlation are synchronous and bounded. The optional worker checks offline endpoints. There is no claim of distributed stream processing.

## System

```mermaid
flowchart LR
  A[Analyst] --> SPA[React shell]
  P[Reporter] --> Form[Support portal]
  SPA --> API[Flask factory]
  Form --> API
  C[Source credential] --> API
  API --> Identity[Identity and policy]
  API --> Intake[Normalize and correlate]
  API --> IR[Investigations and reports]
  Intake --> SQL[(PostgreSQL or SQLite)]
  Identity --> SQL
  IR --> SQL
  API -->|cursor only| SPA
  Worker[Endpoint freshness sweep] --> SQL
  IR -. approved step order only .-> Model[Optional loopback Ollama]
```

## Data flow

```mermaid
flowchart LR
 S[Endpoint or webhook] -->|key| I[Intake]
 U[Analyst] -->|JWT| I
 D[Demo fixtures] -->|separate database| L[Lab intake]
 I --> V[Schema and provenance]
 L --> V
 V -->|rejected digest| Q[(Quarantine)]
 V -->|accepted| E[(Event)]
 E --> R[Versioned rules]
 E --> Local[(Local indicators)]
 Local --> R
 R --> A[(Alert and links)]
 A --> T[Triage]
 T --> C[Incident]
 C --> N[Notes and evidence]
 C --> P[Approval]
 P --> H[Simulated response history]
 H --> X[Report]
 N --> X
```

## Event pipeline

```mermaid
flowchart TD
 A[Rate and body limits] --> B[Source lock or internal source]
 B --> C[UTC conversion and field allowlist]
 C --> D[Deduplicate source + provenance + upstream identity]
 D --> E[Persist in observed-time order]
 E --> F[Exact IOC lookup and action rules]
 F --> G{Window satisfied?}
 G -->|No| H[Keep searchable]
 G -->|Yes| I[Create or extend active alert]
 I --> J[Store rule snapshot, event links and history]
 J --> K[Commit batch and change cursor]
 H --> K
```

## Relational model

```mermaid
erDiagram
 USERS ||--o{ USER_SESSIONS : authenticates
 USERS ||--o{ ACCESS_GRANTS : resets
 USERS ||--o{ EXECUTIONS : requests
 USERS ||--o| RECEIPTS : reads
 SOURCES ||--o{ EVENTS : supplies
 SOURCES ||--o{ QUARANTINE : rejects
 SOURCES ||--o{ ALERTS : groups
 EVENTS ||--o{ ALERT_EVENTS : supports
 ALERTS ||--o{ ALERT_EVENTS : joins
 EVENTS ||--o| EXPOSURES : reports
 INCIDENTS o|--o{ ALERTS : contains
 INCIDENTS ||--o{ EVIDENCE : preserves
 INCIDENTS o|--o{ ACTIVITY : records
 ALERTS o|--o{ ACTIVITY : records
 INCIDENTS ||--o{ EXECUTIONS : scopes
 INCIDENTS o|--o| TICKETS : intake
```

Rule revisions and indicator metadata are snapshotted into JSON so future edits preserve trigger context. Events include indexed observed time, action, host, source and entity fields, a unique digest and a JSONB variant on PostgreSQL. All timestamps in new tables use UTC without database timezone offsets and serialize with Z. Legacy data remains in its original tables.

## Use cases

```mermaid
flowchart LR
 Admin --> Access[Manage grants, sources and revisions]
 Tier1 --> Triage[Acknowledge and escalate]
 Tier2 --> Hunt[Investigate and attach findings]
 Tier2 --> Request[Request simulation]
 Manager --> Review[Approve or reject]
 Auditor --> Read[Review reports, incidents and permitted audit]
 Viewer --> Demo[Read isolated lab]
 Reporter --> Track[Submit and track own ticket]
```

## Investigation sequence

```mermaid
sequenceDiagram
 participant A as Analyst
 participant F as Flask
 participant D as SQL
 participant M as Manager
 A->>F: Escalate alert ID
 F->>D: Lock alert and link incident
 D-->>F: Incident number
 F-->>A: Record or existing link
 A->>F: Request dry run for observed entity
 F->>D: Pending execution and history
 M->>F: Confirm target and decision
 F->>D: Conditional transition from Pending
 D-->>F: Simulated or rejected
 A->>F: Confirm evidence and document resolution
 F->>D: Close incident and resolve alerts
 F-->>A: Download report on request
```

## Lifecycle

```mermaid
stateDiagram-v2
 [*] --> New
 New --> Triaged
 Triaged --> Investigating
 Investigating --> Containment
 Containment --> Remediation
 Remediation --> Recovery
 Recovery --> Closed: Evidence reviewed and resolution
 Closed --> Investigating: Reopen with reason
```

A manager can merge one open incident into another. Alerts transfer, the source becomes Merged and keeps its historical notes and files. Pending requests prevent merge or closure.

## Deployment

```mermaid
flowchart TB
 Browser -->|loopback| Local[Local Flask demo and built assets]
 Local --> Lab[(instance/demo.db)]
 Browser --> TLS[Approved TLS proxy]
 TLS --> N[Nginx static SPA]
 N -->|same origin API| F[Gunicorn threaded Flask]
 F --> PG[(PostgreSQL)]
 M[One-shot migrations] --> PG
 F --> R[(Redis)]
 B[Celery beat] --> R
 R --> W[Restricted Celery worker]
 W --> PG
```

Neither environment can select the other through a request parameter. Redis carries maintenance jobs. SSE is a short authenticated cursor stream over the change log. The browser refreshes authorized queries on cursor changes, retains the last cursor in session storage and also polls every 45 seconds.
