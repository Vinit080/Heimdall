import Brand from "../Brand";
import { useState, useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Bell } from "lucide-react";
import {
  Time,
  Badge,
  Panel,
  Options,
  Load,
  Empty,
  Technical,
  token,
  cache,
  useAction,
  useData,
  useSoc,
  values,
  type RecordData,
} from "./shared";

export function NotificationCenter() {
  const [status, set] = useState("Connecting");
  const { user } = useSoc(),
    notifications = useData(user.role === "Auditor" ? "" : "/notifications");
  useEffect(() => {
    const control = new AbortController();
    let cursor = sessionStorage.getItem("cursor") || "0",
      delay = 1000,
      stopped = false;
    async function connect() {
      while (!stopped) {
        try {
          const res = await fetch("/api/v1/updates?cursor=" + cursor, {
            signal: control.signal,
            headers: { Authorization: "Bearer " + token() },
          });
          if (!res.ok || !res.body) throw new Error();
          const reader = res.body
            .pipeThrough(new TextDecoderStream())
            .getReader();
          let pending = "";
          while (!stopped) {
            const { done, value } = await reader.read();
            if (done) break;
            set("Connected");
            delay = 1000;
            const parts = (pending + value).split("\n\n");
            pending = parts.pop() || "";
            for (const part of parts) {
              if (!part.startsWith("data: ")) continue;
              const next = part.slice(6);
              if (next !== cursor) {
                cursor = next;
                sessionStorage.setItem("cursor", cursor);
                void cache.invalidateQueries({
                  predicate: (q) =>
                    !["/environment", "/auth/me"].includes(
                      String(q.queryKey[0]),
                    ),
                });
              }
            }
          }
        } catch {
          if (!stopped) set(navigator.onLine ? "Polling" : "Offline · stale");
          delay = Math.min(delay * 2, 30000);
        }
        if (!stopped)
          await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }
    void connect();
    return () => {
      stopped = true;
      control.abort();
    };
  }, []);
  return (
    <>
      <small
        className={"connection " + (status === "Connected" ? "online" : "")}
        title={status}
        role="status"
      >
        {status}
      </small>
      {user.role !== "Auditor" && (
        <Link
          aria-label={"Notifications " + (notifications.data?.unread || 0)}
          to="/notifications"
        >
          <Bell />{" "}
          {notifications.data?.unread > 0 && <b>{notifications.data.unread}</b>}
        </Link>
      )}
    </>
  );
}
export function Playbooks() {
  const [params] = useSearchParams(),
    id = params.get("incident_id"),
    q = useData("/playbooks?" + params),
    record = useData(id ? "/incidents/" + id : "");
  const { manager, investigate, demo, user } = useSoc(),
    { feedback, run } = useAction();
  return (
    <div className="stack">
      <h1>Response Playbooks</h1>
      <div className="callout">
        Dry run only · Request review, approve scope, then record a simulated
        response and checklist recommendation. No infrastructure changes.{" "}
        {demo
          ? "Demo self-approval enabled."
          : "A second manager must approve."}
      </div>
      {feedback}
      {id && (
        <Load query={record}>
          {(i) => (
            <Panel title={i.title}>
              <div className="pad row">
                <Link to={"/incidents/" + id}>Return to INC-{id}</Link>
                {investigate &&
                  !["Closed", "Merged"].includes(i.status) &&
                  i.alerts.length > 0 && (
                    <form
                      className="row"
                      onSubmit={(e) => {
                        e.preventDefault();
                        const v = values(e.currentTarget);
                        if (
                          confirm(
                            "Request a simulated response for " +
                              v.target +
                              "?",
                          )
                        )
                          run("/playbooks", {
                            incident_id: Number(id),
                            target: v.target,
                            confirm: true,
                          });
                      }}
                    >
                      <select name="target" aria-label="Response target">
                        <Options
                          items={[
                            ...new Set<string>(
                              i.alerts.map((a: RecordData) => a.entity),
                            ),
                          ]}
                        />
                      </select>
                      <button className="primary">Request simulation</button>
                    </form>
                  )}
              </div>
            </Panel>
          )}
        </Load>
      )}
      <Load query={q}>
        {(d) => (
          <>
            <Panel title="Review queue and history">
              {!d.items.length && (
                <Empty text="Request a dry run from an open incident" />
              )}
              {d.items.map((r: RecordData) => (
                <div key={r.id} className="line">
                  <Link to={"/incidents/" + r.incident_id}>
                    INC-{r.incident_id}
                  </Link>
                  <code>{r.target}</code>
                  {r.action}
                  <Badge value={r.state} />
                  <Time value={r.created} />
                  {manager &&
                    r.state === "Pending" &&
                    (demo || r.requested_by !== user.id) &&
                    ["Approve simulation", "Reject"].map((label) => (
                      <button
                        key={label}
                        onClick={() =>
                          confirm(label + " for " + r.target + "?") &&
                          run(
                            "/playbooks/" + r.id,
                            {
                              approve: label !== "Reject",
                              confirm: true,
                              target: r.target,
                            },
                            "PATCH",
                          )
                        }
                      >
                        {label}
                      </button>
                    ))}
                </div>
              ))}
            </Panel>
            <Panel title="Manual triggers by incident category">
              {Object.entries(d.procedures).map(([k, v]) => (
                <div key={k} className="line">
                  <code>{k}</code>
                  {String(v)}
                </div>
              ))}
            </Panel>
          </>
        )}
      </Load>
    </div>
  );
}

export function Health() {
  const query = useData("/health");
  return (
    <div className="stack">
      <h1>System Health</h1>
      <Panel title="Operational checks">
        <Load query={query}>
          {(data) =>
            Object.entries(data).map(([k, v]) => (
              <div className="line" key={k}>
                <b>{k.replaceAll("_", " ")}</b>
                <code>{v == null ? "Unavailable" : String(v)}</code>
              </div>
            ))
          }
        </Load>
      </Panel>
    </div>
  );
}
export function Reports() {
  const { run, feedback } = useAction(),
    { user } = useSoc(),
    [hours, set] = useState("24");
  return (
    <div className="stack">
      <h1>Reports</h1>
      <div className="row">
        <select
          aria-label="Reporting window"
          value={hours}
          onChange={(e) => set(e.target.value)}
        >
          {[1, 24, 168, 720, 87600].map((h) => (
            <option value={h} key={h}>
              Last {h} hours
            </option>
          ))}
        </select>
        <small>
          Inventory and coverage reports show current state. Open an incident
          for its investigation PDF.
        </small>
      </div>
      {feedback}
      <Panel title="Download records">
        {Object.entries({
          summary: "Executive summary",
          incidents: "Incident activity",
          playbooks: "Playbook history",
          rules: "Detection rule totals",
          "attack-matrix": "ATT&CK mappings",
          ...(user.role !== "Auditor"
            ? {
                events: "Event activity",
                alerts: "Alert activity",
                endpoints: "Endpoint health",
                vulnerabilities: "Asset exposures",
                intelligence: "Indicators",
              }
            : {}),
        }).map(([k, title]) => {
          const current = ["rules", "attack-matrix", "endpoints"].includes(k);
          return (
            <div className="line" key={k}>
              <b>{title}</b>
              <small>{current ? "Current" : hours + " h"}</small>
              {["pdf", "csv", "json"].map((f) => (
                <button
                  key={f}
                  onClick={() =>
                    run(
                      "/reports/" +
                        k +
                        "?format=" +
                        f +
                        (current ? "" : "&hours=" + hours),
                      undefined,
                      "download",
                    )
                  }
                >
                  {f.toUpperCase()}
                </button>
              ))}
            </div>
          );
        })}
      </Panel>
    </div>
  );
}

export function Intake({ tickets = false }: { tickets?: boolean }) {
  const path = tickets ? "/tickets" : "/notifications",
    query = useData(path),
    { read } = useSoc(),
    { feedback, run } = useAction();
  return (
    <div className="stack">
      <h1>{tickets ? "Support intake" : "Notifications"}</h1>
      {feedback}
      <Load query={query}>
        {(d) => (
          <>
            {!tickets && !read && d.unread > 0 && (
              <button onClick={() => run(path, { last: d.items[0].id })}>
                Mark all read · {d.unread}
              </button>
            )}
            <Panel title="Recent activity">
              {!d.items.length && <Empty />}
              {d.items.map((r: RecordData) => (
                <div key={r.id} className="line">
                  <Time value={r.created} />
                  {tickets ? (
                    <details>
                      <summary>
                        HD-{r.id} · {r.subject}
                      </summary>
                      <p>
                        {r.category} · {r.email}
                      </p>
                      <p>{r.description}</p>
                    </details>
                  ) : (
                    <span>
                      {r.id > d.last ? "● " : ""}
                      {r.kind} · {r.text}
                    </span>
                  )}
                  {r.incident_id ? (
                    <Link to={"/incidents/" + r.incident_id}>
                      INC-{r.incident_id}
                    </Link>
                  ) : tickets ? (
                    !read && (
                      <button
                        onClick={() =>
                          confirm("Escalate this report?") &&
                          run(path + "/" + r.id, {}, "PATCH")
                        }
                      >
                        Create incident
                      </button>
                    )
                  ) : (
                    <Link to={"/alerts/" + r.alert_id}>AL-{r.alert_id}</Link>
                  )}
                </div>
              ))}
            </Panel>
          </>
        )}
      </Load>
    </div>
  );
}

export function Support() {
  const env = useData("/environment");
  const { run, feedback } = useAction(),
    [ticket, set] = useState<RecordData>(),
    [track, mode] = useState(false);
  if (env.data?.demo)
    return (
      <main className="login">
        <div className="panel stack">
          <Brand />
          <h1>HEIMDALL Support</h1>
          <p>
            Public reports are disabled in the isolated Demo Lab. Use the
            operational helpdesk for real security concerns.
          </p>
          <Link to="/">Return home</Link>
        </div>
      </main>
    );
  return (
    <main className="login">
      <div className="panel stack">
        <Brand />
        <h1>HEIMDALL Support</h1>
        <p>
          Report a security concern. Omit passwords, secret keys and sensitive
          personal data.
        </p>
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault();
            set(undefined);
            run(
              "/support/" + (track ? "track" : "tickets"),
              values(e.currentTarget),
              "POST",
              set,
            );
          }}
        >
          {track ? (
            <>
              <input name="reference" placeholder="HD-…" required />
              <input
                name="code"
                type="password"
                placeholder="Private tracking code"
                required
              />
            </>
          ) : (
            <>
              <input
                type="email"
                name="email"
                placeholder="Contact email"
                required
              />
              <input name="subject" placeholder="Subject" required />
              <select name="category" aria-label="Category">
                <Options items={["Email", "Account", "Endpoint", "Other"]} />
              </select>
              <textarea
                name="description"
                placeholder="What happened?"
                required
              />
            </>
          )}
          <button className="primary">
            {track ? "Check status" : "Submit report"}
          </button>
        </form>
        {feedback}
        {ticket &&
          (ticket.status ? (
            <Badge value={ticket.status} />
          ) : (
            <div>
              Save {ticket.reference} and its private tracking code{" "}
              <Technical value={ticket.code} />
            </div>
          ))}
        <button
          onClick={() => {
            mode(!track);
            set(undefined);
          }}
        >
          {track ? "New report" : "Track a report"}
        </button>
      </div>
    </main>
  );
}

export function Brief({ id }: { id: string }) {
  const { run, feedback } = useAction(),
    [d, set] = useState<RecordData>();
  return (
    <div className="stack">
      <button
        onClick={() => run("/incidents/" + id + "/brief", {}, "POST", set)}
      >
        Review evidence gaps
      </button>
      {feedback}
      {d && (
        <div className="callout">
          <h2>AI Analyst</h2>
          <p>{d.method}</p>
          <h3>Observed</h3>
          {d.observed.map((v: string) => (
            <p key={v}>{v}</p>
          ))}
          <h3>Unknown</h3>
          <p>
            {d.unknown} {d.gaps.join(" · ")}
          </p>
          <h3>Recommended steps</h3>
          {d.recommendations.map((v: string) => (
            <p key={v}>{v}</p>
          ))}
        </div>
      )}
    </div>
  );
}
