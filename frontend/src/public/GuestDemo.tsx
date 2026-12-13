import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check, FlaskConical, RotateCcw } from "lucide-react";
import Brand from "../Brand";
import { Badge, Empty, Panel } from "../soc/components";

// This workspace only uses synthetic examples and component-local state.
const alerts = [
  {
    title: "Repeated sign-in failures",
    severity: "High",
    host: "idp-01",
    action: "auth.failure",
    evidence:
      "Five failed sign-ins for analyst.lab from 192.0.2.11 in 20 seconds.",
    response: "Verify the sign-in source with the account owner.",
    finding: "The owner confirmed a stale password on a second device.",
  },
  {
    title: "Suspicious email link",
    severity: "High",
    host: "mail-review",
    action: "mail.suspicious",
    evidence:
      "The reply address differs from the sender and the message failed DMARC.",
    response: "Ask the mail team to review the message and its recipients.",
    finding:
      "The mail team confirmed a training exercise. No recipients opened the link.",
  },
  {
    title: "Burst of file encryption",
    severity: "Critical",
    host: "finance-04",
    action: "file.encrypted",
    evidence: "Four ledger files changed within 15 seconds on the same host.",
    response: "Compare file activity with scheduled jobs and check backups.",
    finding:
      "An approved backup job encrypted the files. Backup verification passed.",
  },
  {
    title: "Deception sensor interaction",
    severity: "High",
    host: "decoy-02",
    action: "deception.touch",
    evidence:
      "The sensor recorded a connection from 192.0.2.14, a training watchlist entry.",
    response: "Compare the connection with the sensor test schedule.",
    finding: "The lab operator confirmed a planned sensor check.",
  },
  {
    title: "Endpoint stopped reporting",
    severity: "Medium",
    host: "branch-07",
    action: "endpoint.offline",
    evidence: "The endpoint missed three consecutive heartbeat intervals.",
    response: "Check planned maintenance and verify connectivity.",
    finding: "The endpoint resumed reporting after a scheduled restart.",
  },
  {
    title: "Asset exposure reported",
    severity: "Medium",
    host: "billing-03",
    action: "exposure.reported",
    evidence:
      "Inventory flagged Training Ledger 1.0 for the synthetic advisory LAB-006.",
    response: "Ask the asset owner to confirm the installed version.",
    finding: "A fresh inventory confirmed the upgrade to Training Ledger 1.1.",
  },
];

const stages = [
  { status: "New", action: "Create incident", queue: "New alerts" },
  {
    status: "Investigating",
    action: "Simulate response",
    queue: "Open incidents",
  },
  { status: "Simulated", action: "Close incident", queue: "Open incidents" },
  { status: "Closed", queue: "Closed incidents" },
];
const all = "All alerts";
const filters = [all, ...new Set(stages.map((stage) => stage.queue))];

export default function GuestDemo() {
  const [progress, setProgress] = useState<number[]>(() => alerts.map(() => 0));
  const [selected, select] = useState(0);
  const [filter, setFilter] = useState(all);
  const details = useRef<HTMLDivElement>(null);
  const records = (queue: string) =>
    progress
      .map((_, i) => i)
      .filter((i) => queue === all || stages[progress[i]].queue === queue);
  const visible = records(filter);
  const alert = alerts[selected];
  const step = progress[selected];

  function showDetails() {
    if (window.matchMedia("(max-width: 960px)").matches)
      requestAnimationFrame(() =>
        details.current?.scrollIntoView({ block: "center" }),
      );
  }

  function advance() {
    setProgress(
      progress.map((value, i) => (i === selected ? value + 1 : value)),
    );
    // Keep the investigation visible as it changes queues.
    if (filter !== all) setFilter(stages[step + 1].queue);
    showDetails();
  }

  return (
    <div className="shell guest">
      <header>
        <div className="row">
          <Brand />
          <small className="env">
            <FlaskConical /> Isolated demo
          </small>
        </div>
        <Link to="/login">
          Access Console <ArrowRight />
        </Link>
      </header>
      <main className="workspace">
        <div className="stack overview">
          <div className="pageHead">
            <div>
              <h1>Operations Overview</h1>
              <p>
                Review synthetic alerts and resolve simulated incidents. Refresh
                to clear your changes.
              </p>
            </div>
            <button
              onClick={() => {
                setProgress(alerts.map(() => 0));
                setFilter(all);
                select(0);
              }}
            >
              <RotateCcw /> Reset demo
            </button>
          </div>
          <div className="metrics" role="group" aria-label="Filter queue">
            {filters.map((label) => (
              <button
                className="panel metric"
                key={label}
                aria-pressed={filter === label}
                onClick={() => {
                  setFilter(label);
                  select(records(label)[0] ?? -1);
                }}
              >
                <span>{label}</span>
                <strong>{records(label).length}</strong>
              </button>
            ))}
          </div>
          <div className="split investigate">
            <Panel title={filter}>
              {visible.map((i) => (
                <button
                  className="line"
                  key={i}
                  aria-pressed={i === selected}
                  onClick={() => {
                    select(i);
                    showDetails();
                  }}
                >
                  <span className="grow">
                    <b>{alerts[i].title}</b>
                    <small>
                      AL-{i + 1} · {alerts[i].host} ·{" "}
                      {stages[progress[i]].status}
                    </small>
                  </span>
                  <Badge value={alerts[i].severity} />
                </button>
              ))}
              {!visible.length && <Empty text="No matching records" />}
            </Panel>
            {alert ? (
              <Panel title={alert.title}>
                <div ref={details} className="pad stack">
                  <div className="row" role="status">
                    <Badge value={alert.severity} />
                    <code>AL-{selected + 1}</code>
                    {step > 0 && <code>INC-{selected + 1}</code>}
                    <Badge value={stages[step].status} />
                  </div>
                  <div className="callout">
                    <code>
                      {alert.host} · {alert.action}
                    </code>
                    <p>{alert.evidence}</p>
                  </div>
                  <div>
                    <h3>Recommended response</h3>
                    <p>{alert.response}</p>
                  </div>
                  {step >= 2 && (
                    <div>
                      <h3>Simulated finding</h3>
                      <p>{alert.finding}</p>
                    </div>
                  )}
                  {stages[step].action ? (
                    <button className="primary" onClick={advance}>
                      {stages[step].action} <ArrowRight />
                    </button>
                  ) : (
                    <b className="healthy">
                      <Check /> Incident closed
                    </b>
                  )}
                </div>
              </Panel>
            ) : (
              <button
                onClick={() => {
                  setFilter(all);
                  select(0);
                }}
              >
                View all alerts
              </button>
            )}
          </div>
          <div className="pageHead">
            <p>
              Operational data requires{" "}
              <Link to="/login">admin approval and sign-in</Link>.
            </p>
            <Link to="/demo-guide">
              Local Demo Lab guide <ArrowRight />
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
