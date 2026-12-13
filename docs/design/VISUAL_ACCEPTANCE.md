# HEIMDALL visual acceptance

13 December 2026 · local branch `codex/heimdall-2` · starting commit `cdbe1ee`

## Method

[Approved collage](heimdall-approved-reference.png) · [Five comparison crops](reference/) · [Playwright captures](screens/) · [Artwork provenance and generation prompt](EARTH.md)

The upper image in each comparison is the matching panel from the supplied PNG. The lower image is the implemented page. The comparison script uses the panel's width and height, scales both images proportionally and clips the lower page content beyond the reference viewport. It uses 1440px captures for the public pages and a 1280 × 892 dashboard capture to preserve the aspect ratio of that panel. The originals remain in the screens directory. These are visual assessments. No pixel-perfect match or numerical similarity score is claimed.

The reference and crops stay in the documentation. The website uses HTML, React, CSS, Lucide icons, a separate orbital SVG and a standalone Earth image. Console numbers, rankings and graphs use the API. The public feature previews use screenshots from a disposable demonstration database.

## Reference review

|Reference and route|Screens and comparison|Layout and component fidelity|Typography and color fidelity|Differences and checks|
|---|---|---|---|---|
|Homepage · `/`|[Desktop](screens/home-1440.png) · [Mobile](screens/home-390.png) · [Compare](comparison/home.png)|Horizontal masthead, two-line hero, three actions, right-aligned horizon and continuous six-column strip. The rest of the page includes the explorer, workflow, diagram, actual console captures, research, team, resources, FAQ and CTA.|Inter, platinum headline, tracked eyebrow, graphite navigation and silver CTA. The second pass widened body copy and reduced the orbit line contrast.|The original project mark is preserved in monochrome. Terrain, star field, city lights, line geometry and some text wrapping differ. Verified navigation, asset decoding, mobile menu and demo entry.|
|SOC overview · `/overview`|[Desktop](screens/overview-1440.png) · [Mobile](screens/overview-390.png) · [Light](screens/light.png) · [Compare](comparison/overview.png)|224px sidebar, 64px folded state, 56px top bar, four metrics, clickable vertical bars, severity ring, incidents and ranked rules. Additional operational details expand below the two main rows.|Compact Inter, technical timestamps and identifiers, muted severity colors. Dark, light, high contrast and system preferences remain available.|More navigation entries than the abbreviated mockup. The lab has sparse, uneven intervals. Tied rule counts produce equal bars. Info appears if present. Incident updates come from recorded activity. Checked time window, event and severity links, case history, notifications and theme persistence.|
|Platform · `/platform`|[Desktop](screens/platform-1440.png) · [Mobile](screens/platform-390.png) · [Compare](comparison/platform.png)|Eight options beside a bordered detail area with checklist, actual console preview and documentation link. Wider content and larger type after first review.|Graphite selected state, pale indicator, neutral check marks and Inter headings.|An explicit documentation link and screenshot zoom are added. Technical copy reflects available functions. Tested all eight choices and images, zoom, Escape and resource navigation.|
|Team · `/team`|[Desktop](screens/team-1440.png) · [Mobile](screens/team-390.png) · [Compare](comparison/team.png)|Four horizontal profiles, two columns by two rows, left-aligned monograms, role and specialization tags.|Platinum names, muted roles, small monochrome tags and professional initials.|The reference portraits were illustrative. Four previously published mail contacts came from the original landing page at a01db97. No approved personal social URLs or photographs were found. The four mail links were counted. No email was sent.|
|Architecture · `/architecture`|[Desktop](screens/architecture-1440.png) · [Mobile](screens/architecture-390.png) · [Compare](comparison/architecture.png)|Three outlined groups and directional connectors with stacked central stages. The second pass increased the diagram width and node heights.|Inter labels, muted borders, matte neutral nodes and restrained line icons.|The diagram opens a native dialog for each of its 13 nodes. All 13 were exercised with keyboard dismissal. Sources requiring normalized import are described as such. Response remains simulation only.|

## Responsive and functional checks

Chrome on Windows, Playwright with reduced motion, loopback Flask and Vite servers, synthetic identities and isolated SQLite databases. Width checks compared document scroll width against the viewport. Wide data tables use their own scroll containers.

|Viewport|Home|Console|Platform|Team|Architecture|
|---|---|---|---|---|---|
|1920 × 1080|[Capture](screens/home-1920.png)|[Capture](screens/overview-1920.png)|[Capture](screens/platform-1920.png)|[Capture](screens/team-1920.png)|[Capture](screens/architecture-1920.png)|
|1440 × 900|[Capture](screens/home-1440.png)|[Capture](screens/overview-1440.png)|[Capture](screens/platform-1440.png)|[Capture](screens/team-1440.png)|[Capture](screens/architecture-1440.png)|
|1280 × 800|[Capture](screens/home-1280.png)|[Capture](screens/overview-1280.png)|[Capture](screens/platform-1280.png)|[Capture](screens/team-1280.png)|[Capture](screens/architecture-1280.png)|
|768 × 1024|[Capture](screens/home-768.png)|[Capture](screens/overview-768.png)|[Capture](screens/platform-768.png)|[Capture](screens/team-768.png)|[Capture](screens/architecture-768.png)|
|390 × 844|[Capture](screens/home-390.png)|[Capture](screens/overview-390.png)|[Capture](screens/platform-390.png)|[Capture](screens/team-390.png)|[Capture](screens/architecture-390.png)|

Desktop keeps six strip columns. Tablet uses a compact menu and three strip columns. At 390px the art follows the hero, capabilities use two columns, the team stacks, the feature selector scrolls horizontally and the diagram flows down. The dashboard uses two mobile metric columns, single-column charts and horizontally scrollable incident tables. The mobile alert drawer was checked at 390px and dismissed with Escape.

Other captures include [sign in](screens/login-1440.png), [support](screens/support-1440.png), [research](screens/research-1440.png), [documentation](screens/documentation-1440.png), [demo guide](screens/live-demo-1440.png), [Demo Lab](screens/lab.png), [alerts](screens/alerts.png), [drawer](screens/alert.png), [case](screens/incident.png), [investigations and evidence review](screens/analyst.png), [telemetry](screens/events.png), [endpoints](screens/endpoints.png), [intelligence](screens/intelligence.png), [techniques](screens/attack-matrix.png) and [playbooks](screens/playbooks.png). Nineteen additional console destinations were checked at 1440px and 390px during the demo capture run.

- Operational run passed five tests in 35.6 seconds. Included login protection, preferences, upload, triage, escalation, error retry, keyboard search, feature navigation, responsive checks and accessibility.
- Demo run passed one extended test in 34.0 seconds. Replayed all six scenarios, completed one case through PDF, opened four more cases, followed chart links, checked endpoint and technique pivots and tested the mobile drawer. The final run used application links between views and returned no rate-limit errors.
- Axe checks passed for nine public and authentication routes, seven console routes and a light theme overview. Scans targeted the WCAG 2.0 and 2.1 A and AA rule tags. Initial label mismatches were corrected on contacts, brand, search and profile controls. This is limited automated coverage. No manual screen reader, physical device, Safari or Firefox certification.
- Production TypeScript and Vite build passed. Chrome loaded the compiled bundle through the Flask demo launcher with temporary storage. Verified public routes, sign-in guard, image decoding and the WebP response type. No public system was contacted for functional checks.
- The project does not change an operational database into a demo. In an operational installation the Live Demo action opens setup guidance. A demo installation routes to the isolated, authenticated lab. The support form is disabled in the lab.

## Repeat

From the frontend directory with Chrome and the project dependencies installed. Only enable screenshot publication on the ephemeral testing installation. The preview conversion script uses synthetic captures.

```powershell
$env:TEST_PYTHON = '.venv\Scripts\python.exe'
$env:SCREENSHOTS = '1'
$env:TEST_DEMO = '1'
pnpm exec playwright test operations.spec.ts
node e2e/captures.cjs --previews
$env:TEST_DEMO = '0'
pnpm exec playwright test
node e2e/captures.cjs
pnpm lint
pnpm build
```

The test runner invokes Python from the backend directory. The normal CI run uses its installed interpreter. The nonmatching mode skips by design. The screenshots record the local fixture state at capture time. They are not used as live data, and the comparison images are not loaded by the frontend.
