# Evaluation · 13 December 2026

The baseline and final suites differ because baseline tests relied on anonymous registration, containment, public threat hunts and arbitrary case lookup. Retired behavior is now covered by denial, isolation and authorization tests. An increased test count alone is not evidence of security.

## Reference UI verification

After the visual implementation, the backend passed 56 tests in 28.07 seconds. One earlier repeat crossed an OTP time window between setup and login. The regression test now fixes only the test OTP clock, advances it and checks both expiry and successful verification. Production authentication was unchanged.

The expanded Playwright suites passed five operational tests in 35.6 seconds and one demo workflow in 34.0 seconds, including the selected automated accessibility checks. TypeScript and Vite produced a 358.92 kB entry bundle (112.02 kB gzip) plus separate lab and incident chunks. The stylesheet measured 34.92 kB (9.36 kB gzip). Lint passed with three existing Fast Refresh warnings. The dependency audit reported no known vulnerabilities. The compiled Flask demo also passed a separate Chrome route and WebP decoding smoke test with temporary storage.

See [visual acceptance](design/VISUAL_ACCEPTANCE.md) for the screenshots, comparisons and reproduction commands. The benchmark below predates the additional overview activity lookup. Ingestion and rule processing did not change during the visual work. Read timings have not been remeasured.

## Earlier restructuring checkpoint checks

|Check|Observed result|
|---|---|
|Baseline Python suite|38 passed in 13.84 s|
|Final Python 3.12.6 clean project environment|56 passed in 27.82 s|
|Fresh SQLite and historical copy|Revisions 0001–0004 applied. All historical table row counts preserved excluding the version table. SQLite integrity_check returned ok. No production database access.|
|Chrome and Playwright, demo mode|1 passed in 23.6 s including server startup. Replayed all six scenarios and took A through evidence review, request, simulated approval, closure and PDF download.|
|Chrome and Playwright, operational test installation|2 passed in 13.1 s. Login guard, theme persistence, file import, filters, drawer, escalation, workflow change, navigation, failure recovery and read views. Overview width checks at 390, 1280, 1440 and 1920.|
|Frontend|Frozen pnpm install, TypeScript and Vite build passed. Lint returned success with three Fast Refresh warnings in retained legacy UI helpers.|
|Bundle comparison|Baseline JS 3,851.10 kB, gzip 1,062.81. Final entry 326.70 kB, gzip 101.92. Separate lab 4.08 kB and incident 6.43 kB. CSS 14.44 kB. Fonts separate.|
|Dependency checks|uv pip check clean. pip-audit on resolved lock found no known vulnerabilities. pnpm audit initially flagged two high React Router advisories, clean after router-dom 7.18.5 update. Point-in-time scans only.|
|Static checks|Ruff E9/F63/F7/F82 passed. Bandit medium/high checks passed. detect-secrets scoped scan flagged an HTML password label and an ignored legacy build manifest. No secret value included here. No full-history assurance.|
|Contracts and configuration|OpenAPI 3.0.3 validator passed. Compose and Actions YAML parsed. Actual container build, production Postgres, broker, cloud and Actions were not exercised.|

Browser tests are split by TEST_DEMO. Each command skips the other mode by design. All three tests ran between the two commands. The browser tests use an ephemeral database and generated credentials. Tests include a Windows collector heartbeat with network delivery replaced by a Flask test client. This does not establish reliability on a separate endpoint.

## Reproducible local experiment

Windows, AMD Ryzen 7 5800H, 16 logical processors, 15.34 GiB physical RAM, Python 3.12.6, SQLite in a temporary file, single in-process Flask test client, no provider or queue. Node 24.14.1 and pnpm 11.2.2 for the browser build. Other local work was running. Results are a single development run, not capacity guarantees.

The independent expected-action list in `backend/evaluate_soc.py` creates one positive and one negative group for each of 14 rule categories. Threshold controls use one fewer event, single-event controls use an unrelated action and the indicator pair uses a synthetic local entry and a distinct unmatched domain. The script supplies upstream action labels. It tests the matching logic, not whether a sensor can recognize attacks. This dataset has 57 observations in 28 groups. Prediction requires a matching returned alert action. Results were 14 true positives, 14 true negatives, 0 false positives and 0 false negatives. Precision TP/(TP+FP) and recall TP/(TP+FN) were both 1.00. False-positive rate FP/(FP+TN) was 0.00. There is no independent real-world validation set.

The timed load then submitted 200 sequential batches of 500 benign service.ready observations with distinct upstream IDs across 20 hosts. The database ended with 100,057 events. Timing includes constructing requests, validation, correlation lookup, commits, audit and one 61-second rate-limit retry wait. CPU uses process_time. RSS is sampled after each batch, not a continuous peak.

|Metric|Result|
|---|---:|
|Elapsed ingestion time|100.015 s|
|Average throughput, 100,000 / elapsed|999.85 events/s|
|CPU consumed during load|30.328 s|
|Maximum sampled resident memory|102.97 MiB|
|Positive batch request through alert response P95, 14 samples|29.80 ms|
|Events first page P95|4.42 ms|
|Events filtered by host P95|32.80 ms|
|Alerts first page P95|3.51 ms|
|Incidents first page P95, empty queue|3.09 ms|
|Overview P95, 87,600-hour window|168.24 ms|

Read P95 uses the nearest-rank 95th percentile of 20 sequential calls per route, including response serialization. The ingestion rate relates to mostly benign observations. A dense alert workload would have different costs. Detection timing is the complete positive request, not measured attack onset to detection. There was no asynchronous detection queue. Broker latency, processing delay under load, production network latency and ground-truth MTTD are unmeasured.

Dashboard EPS is count divided by selected elapsed seconds. Mean acknowledgement uses only alerts with an acknowledgement timestamp. Mean resolution uses closed incidents with a closure time. Empty denominators display a dash. Events use observation time, alerts and incidents use creation time, and inventory health is current. Historical replay is explicitly labeled.

## Repeat

From backend, with the project environment and locked requirements installed, run the following. The benchmark creates disposable data and can take several minutes.

```powershell
.\.venv\Scripts\python.exe -m pytest -q
.\.venv\Scripts\python.exe evaluate_soc.py
.\.venv\Scripts\python.exe openapi.py
```

From frontend on Windows with Chrome installed use the following commands. Playwright starts its own API and Vite instances on 18081 and 15179.

```powershell
pnpm install --frozen-lockfile
pnpm lint
pnpm build
pnpm audit --audit-level high
$env:TEST_PYTHON = '.venv\Scripts\python.exe'
$env:TEST_DEMO = '0'
pnpm exec playwright test
$env:TEST_DEMO = '1'
pnpm exec playwright test
```

CI uses its installed Python and Playwright Chromium. Follow the visual acceptance guide to regenerate the documentation images and public demo previews. See .github/workflows/ci.yml for automated checks.
