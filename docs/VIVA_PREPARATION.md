# Viva preparation

## Opening explanation

HEIMDALL connects collection, detection and analyst decisions. The SIEM records observations. An endpoint collector or deception sensor can contribute observations, but analysts can also import a dataset. Structured rules link alerts to specific observations. A case combines those links with notes and uploaded evidence. Threat intelligence supplies attributed context. A response request records scope and a reviewer decision. The report explains the chain using the same stored identifiers.

## Questions to practice

**Why use one Flask application?**

An accepted batch and its alert evidence can commit together. A database transaction is easier to reproduce in a student lab than a chain of services. Celery independently checks sensor freshness. PostgreSQL is the deployment target and SQLite makes the demo portable.

**What is an event versus an alert versus an incident?**

One failed sign-in is an event. Five from the same source and address in five minutes can trigger an alert. A human escalation opens the incident and preserves all five event links. A recorded rule revision explains the decision.

**How does duplicate handling work?**

The source, provenance and upstream ID or retained payload form a fingerprint. Repeating an identical batch does not create another event. Different matching observations can be grouped under one active alert. These are distinct mechanisms. Late records spanning batches may require replay.

**How does EDR fit?**

The foreground sensor reports health and selected metadata. On request it checks changes to file modification times and selected process names. The worker can flag a gap. It does not remotely control hosts. In scenario E a fixture records the connectivity loss.

**How do you avoid false certainty?**

An IOC carries an explicit source. An ATT&CK mapping describes a possible behavior. A scanner finding starts as potential exposure. A static email check can identify anomalies but cannot prove a sender or execute an attachment. Intelligence gaps are unknown.

**What does AI do?**

Facts and references are assembled deterministically. When configured, a local model can rank predefined suggestions. No record text is forwarded and an invalid permutation is discarded. The demo runs without a model. There is no generated factual narrative, autonomous remediation or measured model accuracy.

**How do SOAR and DFIR interact?**

A request names an observed entity. A distinct manager or administrator approves in operations. The system records a simulation and checklist suggestion in the timeline. A file hash supports verification against the submitted bytes. It does not certify custody. The lab alone permits same-person approval for teaching.

**What did you actually evaluate?**

Show the labeled inputs, [measured results](EVALUATION.md), [test code](../backend/tests/test_lab.py), and a downloaded report. Explain that positive cases exercise action rules and do not estimate effectiveness against an unknown attack population.

**What would you do before a pilot?**

Validate migration and restore on representative PostgreSQL data, rotate legacy secrets, verify proxy limits, test Redis delivery and outages, measure late arrival handling and run a consented multi-endpoint trial. Require independent review before adding any real response mechanism.
