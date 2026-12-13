# Examiner walkthrough

1. After setup, run the local demo launcher described in the README. The first run asks you to create your own administrator. Subsequent runs use the same dedicated database. No paid service, model, Docker, Redis or network connection is required after installation and build. Keep the terminal open.
2. Sign in and open Demo Lab. Enable guidance. Start A, pause after the first event, then resume at 4×. The browser advances one recorded observation at a time. Leaving this screen pauses replay. Progress survives reload. Event time is relative to the start and differs from ingestion time.
3. Select the resulting alert. Expand an evidence row, check the rule version, threshold, account, source IP and UTC timestamps. Pivot through the ATT&CK link. Password guessing is a hypothesis. An expired credential could also explain the pattern.
4. Create an incident. Review the timeline and evidence tree. Add a note with the relevant event IDs. Check Evidence reviewed. Review evidence gaps. Open Response actions, choose the observed target and request a simulation. As the demo administrator, approve it and return to the incident. A separate reviewer is required in operations. No endpoint is changed.
5. Advance through triage, investigation, containment, remediation and recovery. These stages record analyst decisions. Verify scope and recovery before recording them. Close with a summary of what was established, uncertainty and lessons learned. Download the PDF. Verify the DEMO heading and event references. Reopen only with justification.
6. Repeat with B–F or review the aggregate overview. Check the filtered queue by selecting a severity and pivot from a chart interval to events. Reports includes JSON and CSV. The six fixtures contain 25 events. With fresh defaults expect seven alerts because scenario D also matches a local synthetic indicator.
7. Administrator only — Reset lab and type RESET DEMO. This clears all lab investigations, source data, evidence, indicators and rule changes. Users and audit history remain. Do not load real records into a demo. The service rejects external telemetry in this mode.

|Replay|Expected primary detection|Investigation focus|
|---|---|---|
|A|5 auth.failure within 300 s|Review successful versus failed authentication|
|B|1 mail.suspicious|Static parsed From, Reply-To, DMARC and defanged domain|
|C|4 file.encrypted within 300 s|Four recorded filenames. No files encrypted|
|D|1 deception.touch plus ioc.match|Pivot on 192.0.2.14 and verify local attribution|
|E|1 endpoint.offline|Recorded gap after heartbeat, no agent connection|
|F|1 exposure.reported|Open Vulnerabilities and mark LAB-006 remediated with a reason. This is a fictional finding|

A Demo Viewer can inspect but cannot drive replay or modify records. Use a facilitator account for the walkthrough. Reset before repeating an entire scenario. Real endpoints and the public intake route are unavailable in this workspace.
