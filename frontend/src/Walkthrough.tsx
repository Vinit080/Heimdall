import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronRight,
  Compass,
  Copy,
  Layers,
  ShieldCheck,
  Terminal,
} from "lucide-react";
import Brand from "./Brand";
import {
  Badge,
  Load,
  Panel,
  token,
  useData,
  useSoc,
  type RecordData,
} from "./soc/shared";
import {
  AGENT_RUN_COMMAND,
  COMPONENTS,
  CURL_INGEST_COMMAND,
  GUIDE_STEPS,
  INGEST_PAYLOAD_TEMPLATE,
  PIPELINE_STAGES,
  ROLE_MATRIX,
  RULES_SPEC,
  type ComponentSpec,
} from "./walkthroughData";

const TABS = [
  { id: "pipeline", label: "How It Works", icon: Layers },
  { id: "guide", label: "Step-by-Step Guide", icon: Compass },
  { id: "components", label: "All Components", icon: ShieldCheck },
  { id: "roles", label: "Roles & API", icon: Terminal },
] as const;

type TabId = (typeof TABS)[number]["id"];

const LIFECYCLE_STAGES = [
  "New",
  "Triaged",
  "Investigating",
  "Containment",
  "Remediation",
  "Recovery",
  "Closed",
];

const CATEGORIES: ComponentSpec["category"][] = [
  "Public & Entry",
  "Shell & Shared UI",
  "Operations & Investigation",
  "Intelligence & Security",
  "Response & Administration",
  "Collectors & Backend Engine",
];

function ScrollTable({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="scroll" role="region" aria-label={label} tabIndex={0}>
      <table>{children}</table>
    </div>
  );
}

function CopyBlock({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="wt-codeWrap">
      <pre>{value}</pre>
      <button
        type="button"
        onClick={() =>
          navigator.clipboard?.writeText(value).then(
            () => {
              setCopied(true);
              setTimeout(() => setCopied(false), 1800);
            },
            () => setCopied(false),
          )
        }
      >
        {copied ? (
          <>
            <Check aria-hidden="true" /> Copied {label}
          </>
        ) : (
          <>
            <Copy aria-hidden="true" /> Copy {label}
          </>
        )}
      </button>
    </div>
  );
}

function LiveStatusStrip() {
  const { user } = useSoc();
  const canReadOps = user?.role && user.role !== "Auditor";
  const overview = useData(canReadOps ? "/overview?hours=24" : "");
  const sources = useData(canReadOps ? "/sources" : "");
  const rules = useData(canReadOps ? "/rules" : "");

  if (!canReadOps) {
    return (
      <div className="callout">
        <b>Auditor workspace access</b>
        <p>
          Your account has read-only compliance visibility into{" "}
          <Link to="/incidents">Incidents</Link>,{" "}
          <Link to="/reports">Reports</Link>,{" "}
          <Link to="/audit">Audit Logs</Link>, and{" "}
          <Link to="/settings">Settings</Link>.
        </p>
      </div>
    );
  }

  return (
    <Load query={overview}>
      {(d) => {
        const sourceCount = Array.isArray(sources.data)
          ? sources.data.length
          : 0;
        const enabledRules = Array.isArray(rules.data)
          ? rules.data.filter((r: RecordData) => r.enabled).length
          : RULES_SPEC.length;
        return (
          <div className="wt-statusGrid">
            <Link className="panel metric" to="/sources">
              <div>Enrolled Sources</div>
              <strong>{sourceCount}</strong>
              <small>Manage ingestion keys →</small>
            </Link>
            <Link className="panel metric" to="/events">
              <div>Events (24h)</div>
              <strong>{Number(d.events || 0).toLocaleString()}</strong>
              <small>Import or inspect telemetry →</small>
            </Link>
            <Link className="panel metric" to="/rules">
              <div>Enabled Rules</div>
              <strong>{enabledRules}</strong>
              <small>Tune correlation windows →</small>
            </Link>
            <Link className="panel metric" to="/alerts">
              <div>Active Alerts</div>
              <strong>{Number(d.alerts || 0).toLocaleString()}</strong>
              <small>Triage and escalate →</small>
            </Link>
            <Link className="panel metric" to="/incidents">
              <div>Active Incidents</div>
              <strong>{Number(d.incidents || 0).toLocaleString()}</strong>
              <small>Investigate &amp; export PDF →</small>
            </Link>
          </div>
        );
      }}
    </Load>
  );
}

export default function Walkthrough({
  inConsole = false,
}: {
  inConsole?: boolean;
}) {
  const [activeTab, setActiveTab] = useState<TabId>("pipeline");
  const [stageIndex, setStageIndex] = useState(0);
  const [componentQuery, setComponentQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const panelsContainerRef = useRef<HTMLDivElement>(null);

  const soc = useSoc();
  const signedIn = inConsole || !!token();
  const canReadOps = inConsole && soc.user?.role !== "Auditor";
  const overviewQuery = useData(canReadOps ? "/overview?hours=24" : "");
  const sourcesQuery = useData(canReadOps ? "/sources" : "");
  const rulesQuery = useData(canReadOps ? "/rules" : "");

  const supportsUntilFound = useMemo(
    () =>
      typeof HTMLElement !== "undefined" &&
      "onbeforematch" in HTMLElement.prototype,
    [],
  );

  useEffect(() => {
    const previous = document.title;
    document.title = "Application Walkthrough | HEIMDALL";
    return () => {
      document.title = previous;
    };
  }, []);

  useEffect(() => {
    const container = panelsContainerRef.current;
    if (!container) return;
    const onBeforeMatch = (e: Event) => {
      const target = e.target as HTMLElement | null;
      const panelId = target?.closest("[role='tabpanel']")?.getAttribute("data-tab");
      if (panelId && TABS.some((t) => t.id === panelId)) {
        setActiveTab(panelId as TabId);
      }
    };
    container.addEventListener("beforematch", onBeforeMatch);
    return () => container.removeEventListener("beforematch", onBeforeMatch);
  }, []);

  useEffect(() => {
    tabRefs.current[activeTab]?.scrollIntoView({
      block: "nearest",
      inline: "nearest",
    });
  }, [activeTab]);

  function selectTab(next: TabId, focus = false) {
    setActiveTab(next);
    if (focus) {
      requestAnimationFrame(() => tabRefs.current[next]?.focus());
    }
  }

  function handleTabKeyDown(e: KeyboardEvent<HTMLButtonElement>, index: number) {
    let nextIndex = -1;
    if (e.key === "ArrowRight") nextIndex = (index + 1) % TABS.length;
    else if (e.key === "ArrowLeft")
      nextIndex = (index - 1 + TABS.length) % TABS.length;
    else if (e.key === "Home") nextIndex = 0;
    else if (e.key === "End") nextIndex = TABS.length - 1;
    if (nextIndex >= 0) {
      e.preventDefault();
      selectTab(TABS[nextIndex].id, true);
    }
  }

  const stage = PIPELINE_STAGES[stageIndex];

  const filteredComponents = useMemo(() => {
    const q = componentQuery.trim().toLowerCase();
    return COMPONENTS.filter((item) => {
      if (selectedCategory !== "All" && item.category !== selectedCategory)
        return false;
      if (!q) return true;
      return [
        item.name,
        item.route,
        item.files,
        item.endpoints,
        item.purpose,
        item.howItWorks,
        ...item.howToUse,
      ]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [componentQuery, selectedCategory]);

  const liveCounts: Record<string, number | undefined> = useMemo(() => {
    const ov = overviewQuery.data;
    const srcs = Array.isArray(sourcesQuery.data) ? sourcesQuery.data : [];
    const rls = Array.isArray(rulesQuery.data) ? rulesQuery.data : [];
    return {
      sources: srcs.length,
      events: ov?.events,
      rules: rls.filter((r: RecordData) => r.enabled).length,
      alerts: ov?.alerts,
      incidents: ov?.incidents,
      endpoints: ov?.endpoints,
    };
  }, [overviewQuery.data, sourcesQuery.data, rulesQuery.data]);

  const liveRules: RecordData[] = Array.isArray(rulesQuery.data)
    ? rulesQuery.data
    : RULES_SPEC;

  const content = (
    <div className="stack walkthrough">
      <div className="pageHead">
        <div>
          <h1>Application Walkthrough</h1>
          <p>
            End-to-end architecture, real pipeline mechanics, and detailed
            component guide with zero mock data.
          </p>
        </div>
        {!inConsole && (
          <div className="row">
            <Link className="wt-btnOutline" to="/documentation">
              Documentation
            </Link>
            <Link
              className="primary wt-headerCta"
              to={signedIn ? "/overview" : "/login"}
            >
              {signedIn ? "Open Console" : "Sign in to Console"}{" "}
              <ArrowRight aria-hidden="true" />
            </Link>
          </div>
        )}
      </div>

      {inConsole ? (
        <LiveStatusStrip />
      ) : (
        <div className="callout">
          <b>Live operational platform · no mock telemetry</b>
          <p>
            All counts, alerts, and cases inside the console come strictly from
            enrolled sources, uploaded datasets, or API ingestion in your
            database.{" "}
            <Link to={signedIn ? "/overview" : "/login"}>
              {signedIn
                ? "Open the authenticated workspace"
                : "Sign in or request access"}
            </Link>{" "}
            to run live operations, or review the complete workflow below.
          </p>
        </div>
      )}

      <div
        role="tablist"
        aria-label="Walkthrough sections"
        className="wt-tablist"
      >
        {TABS.map((tab, idx) => {
          const Icon = tab.icon;
          const isSelected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              ref={(el) => {
                tabRefs.current[tab.id] = el;
              }}
              type="button"
              role="tab"
              id={`wt-tab-${tab.id}`}
              aria-selected={isSelected}
              tabIndex={isSelected ? 0 : -1}
              onClick={() => selectTab(tab.id)}
              onKeyDown={(e) => handleTabKeyDown(e, idx)}
            >
              <Icon aria-hidden="true" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      <div ref={panelsContainerRef} className="wt-panels">
        {/* TAB 1: HOW IT WORKS */}
        <div
          role="tabpanel"
          data-tab="pipeline"
          aria-labelledby="wt-tab-pipeline"
          tabIndex={activeTab === "pipeline" ? 0 : undefined}
          hidden={
            activeTab !== "pipeline"
              ? supportsUntilFound
                ? ("until-found" as unknown as boolean)
                : true
              : undefined
          }
        >
          <div className="wt-panelInner stack">
            <div className="wt-sectionHead">
              <h2>End-to-End Application Flow</h2>
              <p>
                Select any stage to trace how a raw observation moves from
                source enrollment through normalization, correlation, case
                investigation, playbook approval, and report export.
              </p>
            </div>

            <div className="split investigate">
              <Panel title="9 Pipeline Stages">
                {PIPELINE_STAGES.map((item, idx) => (
                  <button
                    type="button"
                    key={item.id}
                    className="line"
                    aria-pressed={idx === stageIndex}
                    onClick={() => setStageIndex(idx)}
                  >
                    <span className="grow">
                      <b>
                        {item.step}. {item.title}
                      </b>
                      <small>{item.module}</small>
                    </span>
                    <code>{item.route}</code>
                  </button>
                ))}
              </Panel>

              <Panel title={`Stage ${stage.step}: ${stage.title}`}>
                <div className="pad stack">
                  <div className="row">
                    <Badge value={stage.module} />
                    <code>{stage.route}</code>
                  </div>
                  <p>{stage.summary}</p>
                  <div className="callout">
                    <b>How it works internally</b>
                    <p>{stage.internals}</p>
                  </div>
                  <div>
                    <h3>API &amp; Role Scope</h3>
                    <p>
                      <code>{stage.endpoint}</code>
                    </p>
                    <p>Allowed roles: {stage.roles}</p>
                  </div>
                  <div>
                    <h3>Inputs &amp; Outputs</h3>
                    <p>{stage.inputsOutputs}</p>
                  </div>
                  <div className="row between">
                    <div className="row">
                      <button
                        type="button"
                        disabled={stageIndex === 0}
                        onClick={() => setStageIndex((i) => Math.max(0, i - 1))}
                      >
                        <ArrowLeft aria-hidden="true" /> Previous
                      </button>
                      <button
                        type="button"
                        disabled={stageIndex === PIPELINE_STAGES.length - 1}
                        onClick={() =>
                          setStageIndex((i) =>
                            Math.min(PIPELINE_STAGES.length - 1, i + 1),
                          )
                        }
                      >
                        Next <ArrowRight aria-hidden="true" />
                      </button>
                    </div>
                    {inConsole && (
                      <Link className="primary wt-actionLink" to={stage.route}>
                        Open {stage.module} <ArrowRight aria-hidden="true" />
                      </Link>
                    )}
                  </div>
                </div>
              </Panel>
            </div>

            <Panel title="7-Stage Incident Lifecycle">
              <div className="pad stack">
                <div className="stages" aria-label="Incident stages">
                  {LIFECYCLE_STAGES.map((s) => (
                    <span key={s} className="done">
                      {s}
                    </span>
                  ))}
                </div>
                <p>
                  Incidents advance strictly one stage at a time. Closing
                  requires checking <strong>Evidence reviewed</strong>, having
                  zero <code>Pending</code> playbook requests, and providing a
                  written resolution summary. Closed incidents can be reopened
                  with justification, and SOC Managers or Admins can merge open
                  incidents while preserving original evidence.
                </p>
              </div>
            </Panel>

            <Panel
              title={
                canReadOps
                  ? "Live Correlation Rules (From Database)"
                  : "Built-in Correlation Rules (Engine Specification)"
              }
              to={inConsole ? "/rules" : undefined}
              link={inConsole ? "Manage rules" : undefined}
            >
              <ScrollTable label="Built-in correlation rules">
                <caption>
                  14 built-in sliding-window detection rules evaluated by{" "}
                  <code>backend/app/soc/engine.py</code>
                </caption>
                <thead>
                  <tr>
                    <th scope="col">Action</th>
                    <th scope="col">Alert Title</th>
                    <th scope="col">Severity</th>
                    <th scope="col">Threshold / Window</th>
                    <th scope="col">ATT&amp;CK</th>
                    <th scope="col">Benign Alternative (Caveat)</th>
                  </tr>
                </thead>
                <tbody>
                  {liveRules.map((r) => (
                    <tr key={r.action}>
                      <td>
                        <code>{r.action}</code>
                      </td>
                      <td>{r.title}</td>
                      <td>
                        <Badge value={r.severity} />
                      </td>
                      <td>
                        {r.threshold} event(s) / {r.window}s
                      </td>
                      <td>{r.technique || "—"}</td>
                      <td>{r.caveat}</td>
                    </tr>
                  ))}
                </tbody>
              </ScrollTable>
            </Panel>
          </div>
        </div>

        {/* TAB 2: STEP-BY-STEP GUIDE */}
        <div
          role="tabpanel"
          data-tab="guide"
          aria-labelledby="wt-tab-guide"
          tabIndex={activeTab === "guide" ? 0 : undefined}
          hidden={
            activeTab !== "guide"
              ? supportsUntilFound
                ? ("until-found" as unknown as boolean)
                : true
              : undefined
          }
        >
          <div className="wt-panelInner stack">
            <div className="wt-sectionHead">
              <h2>How to Use HEIMDALL Step by Step</h2>
              <p>
                Follow these nine sequential steps to configure sources, ingest
                real logs or endpoint heartbeats, investigate alerts, approve a
                response dry run, and export reports.
              </p>
            </div>

            <div className="wt-guideList">
              {GUIDE_STEPS.map((g) => {
                const count = g.metricKey ? liveCounts[g.metricKey] : undefined;
                return (
                  <section className="panel pad stack" key={g.step}>
                    <div className="between">
                      <div className="row">
                        <Badge value={`Step ${g.step}`} />
                        <h3>{g.title}</h3>
                      </div>
                      <div className="row">
                        {count !== undefined && (
                          <span className="badge" data-level={count > 0 ? "Online" : "Low"}>
                            <CheckCircle2 aria-hidden="true" /> Live count: {count}
                          </span>
                        )}
                        {inConsole && (
                          <Link to={g.route}>
                            {g.action} <ArrowRight aria-hidden="true" />
                          </Link>
                        )}
                      </div>
                    </div>
                    <small>
                      Route: <code>{g.route}</code> · Roles: {g.roles}
                    </small>
                    <ol className="wt-ordered">
                      {g.howTo.map((line) => (
                        <li key={line}>{line}</li>
                      ))}
                    </ol>
                    <p className="wt-outcome">
                      <strong>Outcome:</strong> {g.outcome}
                    </p>
                  </section>
                );
              })}
            </div>

            <Panel title="Offline Academic Classroom Mode (Optional)">
              <div className="pad stack">
                <p>
                  If you want an isolated sandboxed classroom walkthrough on
                  local SQLite (<code>backend/instance/demo.db</code>) without
                  affecting your operational database, run{" "}
                  <code>.\backend\.venv\Scripts\python.exe .\backend\demo.py</code>{" "}
                  locally. See{" "}
                  <Link to="/demo-guide">Local Demo Lab guide</Link> for the
                  6-scenario classroom script.
                </p>
              </div>
            </Panel>
          </div>
        </div>

        {/* TAB 3: ALL COMPONENTS */}
        <div
          role="tabpanel"
          data-tab="components"
          aria-labelledby="wt-tab-components"
          tabIndex={activeTab === "components" ? 0 : undefined}
          hidden={
            activeTab !== "components"
              ? supportsUntilFound
                ? ("until-found" as unknown as boolean)
                : true
              : undefined
          }
        >
          <div className="wt-panelInner stack">
            <div className="wt-sectionHead">
              <h2>Every Component Explained in Detail</h2>
              <p>
                Expand any component below to inspect its route, source files,
                API endpoints, role gates, internal behavior, and step-by-step
                usage instructions.
              </p>
            </div>

            <div className="row filters">
              <label htmlFor="wt-comp-search" className="wt-srOnly">
                Filter components
              </label>
              <input
                id="wt-comp-search"
                className="grow"
                type="search"
                placeholder="Search components, routes, files, or API endpoints..."
                value={componentQuery}
                onChange={(e) => setComponentQuery(e.target.value)}
              />
              <label htmlFor="wt-comp-cat" className="wt-srOnly">
                Filter by category
              </label>
              <select
                id="wt-comp-cat"
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
              >
                <option value="All">All categories ({COMPONENTS.length})</option>
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            {CATEGORIES.map((cat) => {
              const items = filteredComponents.filter((c) => c.category === cat);
              if (!items.length) return null;
              return (
                <section key={cat} className="stack">
                  <h3>
                    {cat} ({items.length})
                  </h3>
                  <div className="panel wt-accordion">
                    {items.map((comp) => (
                      <details key={comp.id}>
                        <summary className="wt-summary">
                          <ChevronRight className="wt-chevron" aria-hidden="true" />
                          <span className="wt-summaryTitle">{comp.name}</span>
                          <code>{comp.route}</code>
                        </summary>
                        <div className="pad stack wt-compBody">
                          <p>{comp.purpose}</p>
                          <div className="wt-metaGrid">
                            <div>
                              <strong>Files</strong>
                              <code>{comp.files}</code>
                            </div>
                            <div>
                              <strong>API Endpoints</strong>
                              <code>{comp.endpoints}</code>
                            </div>
                            <div>
                              <strong>Role Access</strong>
                              <span>{comp.roles}</span>
                            </div>
                          </div>
                          <div className="callout">
                            <b>How it works</b>
                            <p>{comp.howItWorks}</p>
                          </div>
                          <div>
                            <strong>How to use</strong>
                            <ol className="wt-ordered">
                              {comp.howToUse.map((step) => (
                                <li key={step}>{step}</li>
                              ))}
                            </ol>
                          </div>
                          {inConsole && comp.route.startsWith("/") && !comp.route.includes("aliases") && (
                            <div>
                              <Link to={comp.route.split(" ")[0]}>
                                Open {comp.name} <ArrowRight aria-hidden="true" />
                              </Link>
                            </div>
                          )}
                        </div>
                      </details>
                    ))}
                  </div>
                </section>
              );
            })}

            {!filteredComponents.length && (
              <Panel title="No matching components">
                <div className="pad">
                  <p>
                    No components matched &ldquo;{componentQuery}&rdquo;. Clear
                    the filter to inspect all {COMPONENTS.length} modules.
                  </p>
                </div>
              </Panel>
            )}
          </div>
        </div>

        {/* TAB 4: ROLES & API */}
        <div
          role="tabpanel"
          data-tab="roles"
          aria-labelledby="wt-tab-roles"
          tabIndex={activeTab === "roles" ? 0 : undefined}
          hidden={
            activeTab !== "roles"
              ? supportsUntilFound
                ? ("until-found" as unknown as boolean)
                : true
              : undefined
          }
        >
          <div className="wt-panelInner stack">
            <div className="wt-sectionHead">
              <h2>Role Permissions &amp; Real Ingestion Quickstart</h2>
              <p>
                HEIMDALL enforces server-side role checks in{" "}
                <code>backend/app/soc/__init__.py</code> and{" "}
                <code>require()</code> across all 6 operational roles.
              </p>
            </div>

            <Panel title="Role-Based Access Control Matrix">
              <ScrollTable label="Role-based access control matrix">
                <caption>
                  Capabilities enforced per role across console views and API
                  endpoints
                </caption>
                <thead>
                  <tr>
                    <th scope="col">Capability</th>
                    <th scope="col">Admin</th>
                    <th scope="col">SOC Manager</th>
                    <th scope="col">Tier 2 Analyst</th>
                    <th scope="col">Tier 1 Analyst</th>
                    <th scope="col">Auditor</th>
                    <th scope="col">Demo Viewer</th>
                  </tr>
                </thead>
                <tbody>
                  {ROLE_MATRIX.map((r) => (
                    <tr key={r.capability}>
                      <td>{r.capability}</td>
                      <td>{r.Admin}</td>
                      <td>{r["SOC Manager"]}</td>
                      <td>{r["Tier 2 Analyst"]}</td>
                      <td>{r["Tier 1 Analyst"]}</td>
                      <td>{r.Auditor}</td>
                      <td>{r["Demo Viewer"]}</td>
                    </tr>
                  ))}
                </tbody>
              </ScrollTable>
            </Panel>

            <Panel title="Telemetry Ingestion Schema & Live Collector Commands">
              <div className="pad stack">
                <div>
                  <h3>1. JSON Dataset Template (Import in Event Explorer)</h3>
                  <p>
                    Save this JSON array as <code>events.json</code> and upload
                    it via <strong>Event Explorer → Import dataset</strong> (or
                    send via <code>POST /api/v1/ingest</code>). Required field:{" "}
                    <code>action</code> plus at least one entity (
                    <code>host</code>, <code>user</code>, <code>src</code>, or{" "}
                    <code>indicator</code>).
                  </p>
                  <CopyBlock label="JSON template" value={INGEST_PAYLOAD_TEMPLATE} />
                </div>

                <div>
                  <h3>2. Authenticated API Ingestion (curl)</h3>
                  <p>
                    First enroll a source in <strong>Data Sources</strong> (
                    <code>/sources</code>) and substitute your one-time{" "}
                    <code>X-Source-Key</code>.
                  </p>
                  <CopyBlock label="curl command" value={CURL_INGEST_COMMAND} />
                </div>

                <div>
                  <h3>3. Windows / Python Endpoint Agent</h3>
                  <p>
                    Enroll a source with kind <code>endpoint</code> matching
                    your exact hostname, then start the foreground collector:
                  </p>
                  <CopyBlock label="agent command" value={AGENT_RUN_COMMAND} />
                </div>
              </div>
            </Panel>
          </div>
        </div>
      </div>
    </div>
  );

  if (inConsole) return content;

  return (
    <div className="shell guest">
      <header>
        <div className="row">
          <Brand />
          <small className="env">
            <Compass aria-hidden="true" /> Application Walkthrough
          </small>
        </div>
        <div className="row">
          <Link to="/">Home</Link>
          <Link to="/support">Support</Link>
          <Link className="primary wt-headerCta" to={signedIn ? "/overview" : "/login"}>
            {signedIn ? "Open Console" : "Access Console"}{" "}
            <ArrowRight aria-hidden="true" />
          </Link>
        </div>
      </header>
      <main className="workspace">{content}</main>
    </div>
  );
}
