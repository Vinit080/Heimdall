import { useState } from "react";
import {
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
  Link,
} from "react-router-dom";
import {
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
} from "lucide-react";
import {
  Time,
  Badge,
  InvestigationDrawer,
  DataTable,
  FilterToolbar,
  Empty,
  Load,
  Options,
  Pivot,
  Technical,
  severities,
  stages,
  useAction,
  useData,
  useSoc,
  values,
  type RecordData,
} from "./shared";
const fields: Record<string, string[]> = {
  events: [
    "id",
    "observed",
    "severity",
    "action",
    "host",
    "src",
    "user",
    "source_id",
    "provenance",
    "process",
    "outcome",
    "dst",
    "indicator",
    "category",
  ],
  alerts: [
    "id",
    "severity",
    "title",
    "entity",
    "count",
    "status",
    "assignee",
    "created",
    "source_id",
    "host",
    "action",
    "first",
    "last",
  ],
  incidents: [
    "id",
    "priority",
    "severity",
    "title",
    "status",
    "assignee",
    "created",
    "category",
    "closed",
  ],
  audit: [
    "id",
    "timestamp",
    "user_id",
    "method",
    "endpoint",
    "status_code",
    "ip_address",
  ],
};
const states = [
  "New",
  "Acknowledged",
  "Investigating",
  "Escalated",
  "Resolved",
  "False positive",
];
const titles: Record<string, string> = {
  alerts: "Alert Center",
  incidents: "Incidents",
  events: "Event Explorer",
  hunting: "Threat Hunting",
  audit: "Audit Logs",
  deception: "Deception",
};
export function Assign({
  path,
  data = {},
}: {
  path: string;
  data?: RecordData;
}) {
  const users = useData("/users"),
    { feedback, run } = useAction();
  return (
    <Load query={users}>
      {(rows) => (
        <form
          className="row"
          onSubmit={(e) => {
            e.preventDefault();
            run(path, { ...data, ...values(e.currentTarget) }, "PATCH");
          }}
        >
          <select name="assignee" aria-label="Assigned analyst">
            <option value="">Unassigned</option>
            {rows
              .filter(
                (u: RecordData) =>
                  u.active && !["Demo Viewer", "Auditor"].includes(u.role),
              )
              .map((u: RecordData) => (
                <option key={u.id}>{u.username}</option>
              ))}
          </select>
          <button>Assign</button>
          {feedback}
        </form>
      )}
    </Load>
  );
}
export function EventList({ rows }: { rows: RecordData[] }) {
  const { user } = useSoc();
  return rows.map((e) => (
    <details key={e.id}>
      <summary>
        <code>EV-{e.id}</code> · {e.action} · <Time value={e.observed} />
      </summary>
      <pre>{JSON.stringify(e, null, 2)}</pre>
      {user.role !== "Auditor" && (
        <Link to={"/events/" + e.id}>Inspect event →</Link>
      )}
    </details>
  ));
}
function Detail({
  kind,
  id,
  close,
}: {
  kind: string;
  id: string;
  close: () => void;
}) {
  const path = "/" + kind + "/" + id,
    query = useData(path),
    { run, feedback } = useAction(),
    nav = useNavigate(),
    { read, manager, investigate } = useSoc();
  const [raw, toggle] = useState(false);
  return (
    <InvestigationDrawer
      close={close}
      title={(kind === "events" ? "Event EV-" : "Alert AL-") + id}
    >
      <Load query={query}>
        {(d) => (
          <>
            <div className="row">
              <Badge value={d.severity} />
              <code>{d.action}</code>
              <Time value={d.observed || d.last} />
            </div>
            <h2>{d.title || d.entity}</h2>
            <div className="row">
              {["src", "host", "user", "indicator"].map(
                (k) => d[k] && <Pivot key={k} field={k} value={d[k]} />,
              )}
              <Technical value={d.entity} />
              <Link to={"/intelligence?q=" + encodeURIComponent(d.entity)}>
                Check intelligence →
              </Link>
            </div>
            {kind === "events" ? (
              <>
                {investigate && (
                  <form
                    className="row"
                    onSubmit={(e) => {
                      e.preventDefault();
                      const v = values(e.currentTarget);
                      run(
                        path + "/finding",
                        {
                          reason: v.reason,
                          incident_id: v.incident
                            ? Number(v.incident)
                            : undefined,
                        },
                        "POST",
                        (r) => nav("/alerts/" + r.id),
                      );
                    }}
                  >
                    <input
                      required
                      name="reason"
                      placeholder="Why is this a finding?"
                    />
                    <input
                      name="incident"
                      type="number"
                      placeholder="Optional incident number"
                    />
                    <button>Record finding</button>
                    {feedback}
                  </form>
                )}
                {d.alerts.map((a: number) => (
                  <Link key={a} to={"/alerts/" + a}>
                    Related alert #{a}
                  </Link>
                ))}
                {d.raw && (
                  <button onClick={() => toggle(!raw)}>
                    Show {raw ? "normalized" : "redacted raw"}
                  </button>
                )}
                <pre>
                  {JSON.stringify(
                    raw ? d.raw : { ...d, raw: undefined },
                    null,
                    2,
                  )}
                </pre>
              </>
            ) : (
              <>
                {d.action === "analyst.finding" ? (
                  <div className="callout">
                    Analyst finding · {d.rule.actor}
                    <p>{d.rule.reason}</p>
                  </div>
                ) : (
                  <div className="callout">
                    <b>Why this alert fired</b>
                    <p>
                      Rule {d.action} v{d.rule.version} requires{" "}
                      {d.rule.threshold} matching event(s) for one entity from
                      the same source within {d.rule.window}s. Severity is set
                      by the rule.
                    </p>
                    <p>
                      {d.rule.confidence} · Consider{" "}
                      {d.rule.caveat.toLowerCase()}.
                    </p>
                    {d.rule.technique && (
                      <Link to={"/attack-matrix?q=" + d.rule.technique}>
                        {d.rule.technique} · Possible technique
                      </Link>
                    )}
                  </div>
                )}
                {d.incident_id ? (
                  <Link to={"/incidents/" + d.incident_id}>
                    Open incident #{d.incident_id} →
                  </Link>
                ) : (
                  !read && (
                    <div className="row">
                      <select
                        aria-label="Alert status"
                        value={d.status}
                        onChange={(e) =>
                          run(
                            "/alerts",
                            { ids: [d.id], status: e.target.value },
                            "PATCH",
                          )
                        }
                      >
                        <Options
                          items={states.filter((v) => v !== "Escalated")}
                        />
                      </select>
                      <button
                        className="primary"
                        onClick={() =>
                          run(path + "/escalate", {}, "POST", (i) =>
                            nav("/incidents/" + i.id),
                          )
                        }
                      >
                        Create incident
                      </button>
                    </div>
                  )
                )}
                {manager && <Assign path="/alerts" data={{ ids: [d.id] }} />}
                {feedback}
                <h3>Supporting events · {d.count}</h3>
                <EventList rows={d.events} />
                {d.events.map(
                  (e: RecordData) =>
                    e.details.match && (
                      <div key={e.id} className="callout">
                        Local match · {e.details.match.source} ·{" "}
                        {e.details.match.classification} · EV-{e.id}
                      </div>
                    ),
                )}
                {d.count > 200 && <small>First 200 events shown</small>}
                {d.related.map((a: RecordData) => (
                  <Link key={a.id} to={"/alerts/" + a.id}>
                    Related AL-{a.id} · {a.title}
                  </Link>
                ))}
                {!read && (
                  <form
                    className="row"
                    onSubmit={(e) => {
                      e.preventDefault();
                      const form = e.currentTarget;
                      run(
                        "/alerts",
                        { ids: [d.id], ...values(form) },
                        "PATCH",
                        () => form.reset(),
                      );
                    }}
                  >
                    <input
                      name="note"
                      placeholder="Add analyst note"
                      required
                    />
                    <button>Add note</button>
                  </form>
                )}
                {d.history.map((h: RecordData) => (
                  <div key={h.id}>
                    <Time value={h.created} /> · {h.actor} · {h.kind}
                    <p>{h.text}</p>
                  </div>
                ))}
              </>
            )}
          </>
        )}
      </Load>
    </InvestigationDrawer>
  );
}
export default function Queue({ kind }: { kind: string }) {
  const type = ["deception", "hunting"].includes(kind) ? "events" : kind,
    cols = fields[type],
    { id } = useParams(),
    nav = useNavigate(),
    { search } = useLocation(),
    [params, set] = useSearchParams();
  const { user, read, manager, investigate, demo } = useSoc();
  const key = "views-" + user.id + "-" + kind + "-" + demo;
  const [views, save] = useState<Record<string, string>>(() =>
    JSON.parse(localStorage.getItem(key) || "{}"),
  );
  const [shown, display] = useState<string[]>(
    () =>
      JSON.parse(localStorage.getItem(key + "cols") || "null") ||
      cols.slice(0, type === "events" ? 9 : 8),
  );
  const filters = new URLSearchParams(params);
  if (kind === "deception") filters.set("category", "deception");
  const query = useData("/" + type + "?" + filters),
    { run, feedback } = useAction(),
    [ids, pick] = useState<number[]>([]),
    [message, msg] = useState("");
  function change(k: string, value: string) {
    const next = new URLSearchParams(params);
    if (k !== "page") next.delete("page");
    if (value) next.set(k, value);
    else next.delete(k);
    pick([]);
    set(next);
  }
  function sort(k: string) {
    params.set(
      "order",
      params.get("sort") === k && params.get("order") === "asc"
        ? "desc"
        : "asc",
    );
    change("sort", k);
  }
  const base = "/" + kind;
  return (
    <div className="stack">
      <div className="pageHead">
        <h1>{titles[kind]}</h1>
        {type === "events" && investigate && !demo && (
          <label className="upload">
            Import dataset
            <input
              aria-label="Import dataset"
              type="file"
              accept=".csv,.json,.jsonl"
              onChange={(e) => {
                if (e.target.files?.length) {
                  const f = new FormData();
                  f.append("file", e.target.files[0]);
                  msg("");
                  run("/events", f, "POST", (r) =>
                    msg(
                      r.accepted +
                        " accepted · " +
                        r.duplicates +
                        " duplicates · " +
                        r.rejected +
                        " rejected",
                    ),
                  );
                  e.target.value = "";
                }
              }}
            />
          </label>
        )}
      </div>
      {message && <p role="status">{message}</p>}
      {type !== "audit" && (
        <>
          <FilterToolbar>
            <form
              className="row grow"
              key={search}
              onSubmit={(e) => {
                e.preventDefault();
                const data = values(e.currentTarget);
                change(data.field, data.term);
              }}
            >
              <select name="field" aria-label="Filter field">
                <option value="q">All fields</option>
                <Options
                  items={cols
                    .filter(
                      (k) =>
                        ![
                          "count",
                          "observed",
                          "created",
                          "first",
                          "last",
                          "closed",
                        ].includes(k),
                    )
                    .concat(
                      type === "incidents"
                        ? ["source_id", "technique"]
                        : ["technique"],
                    )}
                />
              </select>
              <input
                className="grow"
                aria-label="Search or add filter"
                placeholder="Search or add filter…"
                name="term"
                defaultValue={params.get("q") || ""}
              />
              <button>Apply</button>
            </form>
            <select
              aria-label="Severity"
              value={params.get("severity") || ""}
              onChange={(e) => change("severity", e.target.value)}
            >
              <option value="">All severities</option>
              <Options items={severities} />
            </select>
            {type !== "events" && (
              <select
                aria-label="Status"
                value={params.get("status") || ""}
                onChange={(e) => change("status", e.target.value)}
              >
                <option value="">All statuses</option>
                <Options items={type === "alerts" ? states : stages} />
              </select>
            )}
            <select
              aria-label="Range"
              value={params.get("hours") || ""}
              onChange={(e) => change("hours", e.target.value)}
            >
              <option value="">All time</option>
              {[1, 24, 168, 720, 87600].map((h) => (
                <option value={h} key={h}>
                  {h} h
                </option>
              ))}
            </select>
          </FilterToolbar>
          <div className="row">
            {Array.from(params)
              .filter(([k]) => !["page", "order", "sort"].includes(k))
              .map(([k, v]) => (
                <button key={k} onClick={() => change(k, "")}>
                  {k} · {v} ×
                </button>
              ))}
            {search && (
              <button
                className="plain"
                onClick={() => {
                  pick([]);
                  set({});
                }}
              >
                Clear all
              </button>
            )}
            <div className="grow" />
            <select
              aria-label="Saved views"
              value=""
              onChange={(e) => {
                set(views[e.target.value]);
                pick([]);
              }}
            >
              <option value="" disabled>
                Saved views
              </option>
              <Options items={Object.keys(views)} />
            </select>
            <button
              onClick={() => {
                const name = prompt("View name");
                if (name) {
                  const next = { ...views, [name]: params.toString() };
                  save(next);
                  localStorage.setItem(key, JSON.stringify(next));
                }
              }}
            >
              Save view
            </button>
            {["csv", "json"].map((format) => (
              <button
                key={format}
                onClick={() =>
                  run(
                    "/reports/" + type + "?" + filters + "&format=" + format,
                    undefined,
                    "download",
                  )
                }
              >
                {format.toUpperCase()}
              </button>
            ))}
            <details className="columns">
              <summary title="Columns">
                <SlidersHorizontal /> Columns
              </summary>
              <div className="panel pad">
                {cols.map((k) => (
                  <label key={k}>
                    <input
                      type="checkbox"
                      checked={shown.includes(k)}
                      onChange={() => {
                        const next = shown.includes(k)
                          ? shown.filter((c) => c !== k)
                          : [...shown, k];
                        if (next.length) {
                          display(next);
                          localStorage.setItem(
                            key + "cols",
                            JSON.stringify(next),
                          );
                        }
                      }}
                    />
                    {k}
                  </label>
                ))}
              </div>
            </details>
          </div>
        </>
      )}
      {ids.length > 0 && (
        <div className="row">
          {ids.length} selected
          <button
            onClick={() =>
              run("/alerts", { ids, status: "Acknowledged" }, "PATCH", () =>
                pick([]),
              )
            }
          >
            Acknowledge
          </button>
          {manager && <Assign path="/alerts" data={{ ids }} />}
          <button onClick={() => pick([])}>Deselect</button>
        </div>
      )}
      {feedback}
      <Load query={query}>
        {(d) => (
          <section className="panel">
            <DataTable>
              <thead>
                <tr>
                  {type === "alerts" && !read && <th>Select</th>}
                  {shown.map((k) => (
                    <th key={k}>
                      {type === "audit" ||
                      ["count", "closed", "first", "last"].includes(k) ? (
                        k
                      ) : (
                        <button className="plain" onClick={() => sort(k)}>
                          {k.replace("_", " ")} <ArrowUpDown />
                        </button>
                      )}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {d.items.map((r: RecordData) => (
                  <tr key={r.id}>
                    {type === "alerts" && !read && (
                      <td>
                        <input
                          type="checkbox"
                          aria-label={"Select " + r.id}
                          disabled={!!r.incident_id}
                          checked={ids.includes(r.id)}
                          onChange={() =>
                            pick(
                              ids.includes(r.id)
                                ? ids.filter((i) => i !== r.id)
                                : [...ids, r.id],
                            )
                          }
                        />
                      </td>
                    )}
                    {shown.map((k, i) => (
                      <td key={k}>
                        {i === 0 && type !== "audit" ? (
                          <Link to={base + "/" + r.id + search}>
                            {k === "id"
                              ? (type === "incidents"
                                  ? "INC"
                                  : type.slice(0, 2).toUpperCase()) +
                                "-" +
                                r.id
                              : r[k] || "Inspect"}
                          </Link>
                        ) : ["severity", "status"].includes(k) ? (
                          <Badge value={r[k]} />
                        ) : [
                            "observed",
                            "created",
                            "closed",
                            "timestamp",
                            "first",
                            "last",
                          ].includes(k) ? (
                          <Time value={r[k]} />
                        ) : [
                            "host",
                            "src",
                            "user",
                            "dst",
                            "indicator",
                          ].includes(k) ? (
                          <Pivot field={k} value={r[k]} />
                        ) : (
                          r[k] || "—"
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </DataTable>
            {!d.items.length && <Empty />}
            <div className="row pad">
              <small className="grow">
                {d.total} records · Page {d.page} of{" "}
                {Math.max(1, Math.ceil(d.total / d.size))}
              </small>
              <button
                title="Previous"
                disabled={d.page === 1}
                onClick={() => change("page", String(d.page - 1))}
              >
                <ChevronLeft />
              </button>
              <button
                title="Next"
                disabled={d.total <= d.page * d.size}
                onClick={() => change("page", String(d.page + 1))}
              >
                <ChevronRight />
              </button>
            </div>
          </section>
        )}
      </Load>
      {id && ["events", "alerts"].includes(type) && (
        <Detail key={id} kind={type} id={id} close={() => nav(base + search)} />
      )}
    </div>
  );
}
