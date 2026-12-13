import {
  useNavigate,
  Link,
  useSearchParams,
  useParams,
} from "react-router-dom";
import { useState } from "react";
import {
  Badge,
  DataTable,
  InvestigationDrawer,
  Empty,
  Load,
  Panel,
  Options,
  Pivot,
  Time,
  values,
  useAction,
  useData,
  useSoc,
  type RecordData,
} from "./shared";
import { Assign } from "./Queue";

export function Endpoints() {
  const query = useData("/sources"),
    { id } = useParams();
  return (
    <div className="stack">
      <div className="pageHead">
        <h1>Endpoints</h1>
        <Link to="/sources">Manage sources →</Link>
      </div>
      <Panel title="Heartbeat inventory">
        <Load query={query}>
          {(rows) => {
            const endpoints = rows.filter(
              (r: RecordData) => r.kind === "endpoint",
            );
            return endpoints.length ? (
              <DataTable>
                <thead>
                  <tr>
                    {[
                      "Endpoint",
                      "Status",
                      "Last heartbeat",
                      "Observations",
                      "Investigate",
                    ].map((label) => (
                      <th key={label}>{label}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {endpoints.map((e: RecordData) => (
                    <tr key={e.id}>
                      <td>
                        <Link to={"/endpoints/" + e.id}>{e.name}</Link>
                      </td>
                      <td>
                        <Badge value={e.status} />
                      </td>
                      <td>
                        <Time value={e.last_seen} />
                      </td>
                      <td>{e.accepted}</td>
                      <td>
                        <div className="row">
                          <Link to={"/events?source_id=" + e.id}>
                            Telemetry
                          </Link>
                          <Link to={"/alerts?source_id=" + e.id}>
                            Detections
                          </Link>
                          <Link to={"/incidents?source_id=" + e.id}>
                            Incidents
                          </Link>
                          <Link
                            to={
                              "/vulnerabilities?host=" +
                              encodeURIComponent(e.details.host || e.name)
                            }
                          >
                            Exposures
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </DataTable>
            ) : (
              <Empty text="No registered endpoints in this view" />
            );
          }}
        </Load>
      </Panel>
      {id && <EndpointDetails id={id} />}
    </div>
  );
}
function EndpointDetails({ id }: { id: string }) {
  const navigate = useNavigate(),
    sources = useData("/sources"),
    events = useData("/events?size=5&source_id=" + id),
    cases = useData("/incidents?size=5&source_id=" + id);
  return (
    <InvestigationDrawer
      title="Endpoint details"
      close={() => navigate("/endpoints")}
    >
      <Load query={sources}>
        {(data) => {
          const e = data.find(
            (v: RecordData) => String(v.id) === id && v.kind === "endpoint",
          );
          return e ? (
            <>
              <h2>
                {e.name} <Badge value={e.status} />
              </h2>
              <Time value={e.last_seen} />
              {Object.entries(e.details).map(([k, v]) => (
                <code key={k}>
                  {k} · {String(v)}
                </code>
              ))}
            </>
          ) : (
            <Empty />
          );
        }}
      </Load>
      <Panel title="Telemetry history" to={"/events?source_id=" + id}>
        <Load query={events}>
          {(d) =>
            d.total ? (
              d.items.map((e: RecordData) => (
                <Link className="line" key={e.id} to={"/events/" + e.id}>
                  {e.action}
                  <Time value={e.observed} />
                </Link>
              ))
            ) : (
              <Empty />
            )
          }
        </Load>
      </Panel>
      <Panel title="Associated incidents" to={"/incidents?source_id=" + id}>
        <Load query={cases}>
          {(d) =>
            d.total ? (
              d.items.map((e: RecordData) => (
                <Link className="line" key={e.id} to={"/incidents/" + e.id}>
                  {e.title}
                  <Badge value={e.status} />
                </Link>
              ))
            ) : (
              <Empty />
            )
          }
        </Load>
      </Panel>
    </InvestigationDrawer>
  );
}
export function Intel() {
  const [params, set] = useSearchParams(),
    query = useData("/intelligence?" + params),
    { investigate } = useSoc(),
    { feedback, run } = useAction();
  return (
    <div className="stack">
      <h1>Threat Intelligence</h1>
      <p>
        Local observations only. An absent match means reputation is unknown.
      </p>
      <form
        className="row"
        onSubmit={(e) => {
          e.preventDefault();
          set(values(e.currentTarget));
        }}
      >
        <input
          className="grow"
          aria-label="Find an indicator"
          placeholder="Find an indicator"
          name="q"
          defaultValue={params.get("q") || ""}
        />
        <button>Search</button>
      </form>
      {investigate && (
        <details>
          <summary>Record an indicator</summary>
          <form
            className="row pad"
            onSubmit={(e) => {
              e.preventDefault();
              const v = values(e.currentTarget);
              run(
                "/intelligence",
                { ...v, confidence: Number(v.confidence) },
                "POST",
                () => set({ q: v.value }),
              );
            }}
          >
            <select name="kind" aria-label="Indicator type">
              <Options items={["IP", "Domain", "Email", "SHA-256", "URL"]} />
            </select>
            <input name="value" required placeholder="Indicator" />
            <input name="source" placeholder="Source / attribution" required />
            <select name="classification" aria-label="Classification">
              <Options items={["Unknown", "Suspicious", "Malicious"]} />
            </select>
            <input
              name="confidence"
              required
              type="number"
              min="0"
              max="100"
              placeholder="Confidence %"
            />
            <button>Save</button>
          </form>
        </details>
      )}
      {feedback}
      <Panel title="Local repository">
        <Load query={query}>
          {(d) => (
            <>
              {!d.total && <Empty />}
              {d.items.map((i: RecordData) => (
                <div className="line" key={i.id}>
                  <Badge value={i.classification} />
                  <code>{i.value.replaceAll(".", "[.]")}</code>
                  {i.source} · {i.confidence}%
                  <Time value={i.last_seen || i.created} />
                  <Link to={"/events?q=" + encodeURIComponent(i.value)}>
                    Events →
                  </Link>
                </div>
              ))}
              <Pages data={d} />
            </>
          )}
        </Load>
      </Panel>
    </div>
  );
}

function Pages({ data }: { data: RecordData }) {
  const [params, set] = useSearchParams();
  function move(n: number) {
    params.set("page", String(n));
    set(params);
  }
  return data.total > data.size ? (
    <div className="row pad">
      <button disabled={data.page === 1} onClick={() => move(data.page - 1)}>
        Previous
      </button>
      <button
        disabled={data.page * data.size >= data.total}
        onClick={() => move(data.page + 1)}
      >
        Next
      </button>
    </div>
  ) : null;
}

export function Matrix() {
  const [detail, show] = useState<RecordData>(),
    data = useData("/attack-matrix"),
    [params, set] = useSearchParams(),
    q = params.get("q") || "",
    [mode, choose] = useState("Mapped");
  return (
    <div className="stack">
      <h1>MITRE ATT&CK</h1>
      <p>
        Enterprise v17.1 · Observations are rule matches and require analyst
        confirmation. Select a technique to inspect evidence.
      </p>
      <div className="row">
        <input
          aria-label="Search technique or tactic"
          placeholder="Search technique or tactic"
          value={q}
          onChange={(e) => set({ q: e.target.value }, { replace: true })}
        />
        <select
          aria-label="Technique scope"
          value={mode}
          onChange={(e) => choose(e.target.value)}
        >
          <Options items={["Mapped", "Observed", "Uncovered", "All"]} />
        </select>
      </div>
      <Load query={data}>
        {(rows) => {
          const shown = rows.filter(
            (m: RecordData) =>
              (mode === "All" ||
                (mode === "Observed"
                  ? m.observed
                  : mode === "Uncovered"
                    ? !m.rule
                    : m.rule || m.observed)) &&
              [m.id, m.name, ...m.tactics]
                .join(" ")
                .toLowerCase()
                .includes(q.toLowerCase()),
          );
          return shown.length ? (
            <div className="trio">
              {Array.from(
                new Set<string>(shown.flatMap((r: RecordData) => r.tactics)),
              )
                .sort()
                .map((t) => (
                  <Panel title={t.replaceAll("-", " ")} key={t}>
                    {shown
                      .filter((r: RecordData) => r.tactics.includes(t))
                      .map((r: RecordData) => (
                        <button
                          className="technique"
                          key={r.id}
                          onClick={() => show(r)}
                        >
                          <code>{r.id}</code>
                          {r.name}
                          <Badge
                            value={
                              r.observed
                                ? r.observed + " observed"
                                : r.rule
                                  ? "Rule enabled"
                                  : "Uncovered"
                            }
                          />
                        </button>
                      ))}
                  </Panel>
                ))}
            </div>
          ) : (
            <Empty />
          );
        }}
      </Load>
      {detail && (
        <InvestigationDrawer
          close={() => show(undefined)}
          title={detail.id + " · " + detail.name}
        >
          <p>{detail.tactics.join(" · ")}</p>
          <h3>Detection coverage</h3>
          {detail.rule ? (
            <Link to="/rules">
              {detail.rule.title} · v{detail.rule.version}
            </Link>
          ) : (
            <p>No enabled mapping</p>
          )}
          <Link to={"/alerts?technique=" + detail.id}>
            Related alerts ({detail.observed})
          </Link>
          <Link to={"/events?technique=" + detail.id}>Supporting events</Link>
          <Link to={"/incidents?technique=" + detail.id}>Linked incidents</Link>
          <a href={detail.url} rel="noreferrer" target="_blank">
            MITRE reference ↗
          </a>
        </InvestigationDrawer>
      )}
    </div>
  );
}
export function Vulnerabilities() {
  const [params] = useSearchParams(),
    q = useData("/vulnerabilities?" + params),
    { investigate, manager } = useSoc(),
    { feedback, run } = useAction();
  return (
    <div className="stack">
      <h1>Vulnerabilities</h1>
      <p>
        Imported observations are potential exposures until an analyst verifies
        applicability.
      </p>
      {investigate && (
        <form
          className="row"
          onSubmit={(e) => {
            e.preventDefault();
            run("/vulnerabilities", values(e.currentTarget));
          }}
        >
          {["host", "software", "version", "cve", "source"].map((k) => (
            <input key={k} name={k} required placeholder={k} />
          ))}
          <button>Record exposure</button>
        </form>
      )}
      {feedback}
      <Panel title="Asset findings">
        <Load query={q}>
          {(d) => (
            <>
              {!d.total && <Empty />}
              {d.items.map((v: RecordData) => (
                <details key={v.id}>
                  <summary>
                    <Badge value={v.status} /> {v.cve} · {v.host} · {v.software}{" "}
                    {v.version}
                  </summary>
                  <div className="stack pad">
                    <div className="row">
                      <Pivot field="host" value={v.host} />
                      <Link to={"/events/" + v.event_id}>
                        {v.source} · EV-{v.event_id}
                      </Link>
                      {v.cve.startsWith("CVE-") && (
                        <a
                          target="_blank"
                          rel="noreferrer"
                          href={"https://nvd.nist.gov/vuln/detail/" + v.cve}
                        >
                          NVD ↗
                        </a>
                      )}
                    </div>
                    <p>
                      {v.assignee || "Unassigned"} · Due <Time value={v.due} />{" "}
                      · {v.reason}
                    </p>
                    {manager && <Assign path={"/vulnerabilities/" + v.id} />}
                    {investigate && (
                      <form
                        className="row"
                        onSubmit={(e) => {
                          e.preventDefault();
                          const data = values(e.currentTarget);
                          run(
                            "/vulnerabilities/" + v.id,
                            {
                              ...data,
                              due: data.due ? data.due + "T00:00:00Z" : "",
                            },
                            "PATCH",
                          );
                        }}
                      >
                        <select
                          name="status"
                          aria-label="Disposition"
                          defaultValue={v.status}
                        >
                          <Options
                            items={[
                              "Potential",
                              "Confirmed",
                              "Remediated",
                              "False positive",
                              ...(manager ? ["Risk accepted"] : []),
                            ]}
                          />
                        </select>
                        <input
                          name="reason"
                          placeholder="Justification"
                          required
                        />
                        <input aria-label="Due" name="due" type="date" />
                        <button>Update finding</button>
                      </form>
                    )}
                  </div>
                </details>
              ))}
              <Pages data={d} />
            </>
          )}
        </Load>
      </Panel>
    </div>
  );
}

export function Phishing() {
  const [result, save] = useState<RecordData>(),
    { run, feedback } = useAction(),
    { read } = useSoc();
  return (
    <div className="stack">
      <h1>Phishing Analysis</h1>
      <p>
        Local static inspection. Header results are reported claims. No external
        lookup or attachment execution. Use sanitized messages only.
      </p>
      {!read && (
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            save(undefined);
            const file = f.get("file") as File;
            run(
              "/phishing",
              file.size ? f : { message: f.get("message") },
              "POST",
              save,
            );
          }}
        >
          <textarea
            name="message"
            rows={7}
            placeholder="Paste message text or headers and body"
          />
          <div className="row">
            <label>
              Or upload .eml
              <input type="file" name="file" accept=".eml" />
            </label>
            <button className="primary">Inspect message</button>
          </div>
        </form>
      )}
      {feedback}
      {result && (
        <Panel title={result.analysis.action}>
          <div className="stack pad">
            <p>{result.analysis.details.reason}</p>
            <pre>{JSON.stringify(result.analysis.details, null, 2)}</pre>
            <p>
              Verify sender identity independently and check mail gateway logs.
            </p>
            {result.alerts.map((id: number) => (
              <Link key={id} to={"/alerts/" + id}>
                Investigate alert #{id} →
              </Link>
            ))}
            {result.duplicates > 0 && (
              <small>
                Previously inspected · search the email digest in recorded
                observations
              </small>
            )}
          </div>
        </Panel>
      )}
      <Link to="/events?category=mail">Recorded observations →</Link>
    </div>
  );
}
