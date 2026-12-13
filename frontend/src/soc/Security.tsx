import { Link, useSearchParams, useParams } from "react-router-dom";
import { useState } from "react";
import {
  Badge,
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
              (r: RecordData) =>
                r.kind === "endpoint" && (!id || String(r.id) === id),
            );
            return endpoints.length ? (
              endpoints.map((e: RecordData) => (
                <div className="stack pad" key={e.id}>
                  <div className="line">
                    <Link to={"/endpoints/" + e.id}>{e.name}</Link>
                    <Badge value={e.status} />
                    <Time value={e.last_seen} />
                  </div>
                  <div className="row">
                    {Object.entries(e.details)
                      .filter(([, v]) => v)
                      .map(([k, v]) => (
                        <code key={k}>
                          {k} · {String(v)}
                        </code>
                      ))}
                  </div>
                  <div className="row">
                    <Link to={"/events?source_id=" + e.id}>Telemetry</Link>
                    <Link to={"/alerts?source_id=" + e.id}>Detections</Link>
                    <Link
                      to={
                        "/vulnerabilities?host=" +
                        encodeURIComponent(e.details.host || e.name)
                      }
                    >
                      Exposures
                    </Link>
                  </div>
                </div>
              ))
            ) : (
              <Empty text="No registered endpoints in this view" />
            );
          }}
        </Load>
      </Panel>
    </div>
  );
}

export function Intel() {
  const [params, set] = useSearchParams(),
    query = useData("/intelligence?" + params),
    { investigate } = useSoc(),
    { feedback, run } = useAction();
  return (
    <div className="stack">
      <h1>Intelligence Hub</h1>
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
  const data = useData("/attack-matrix"),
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
                        <details key={r.id}>
                          <summary>
                            {r.id} · {r.name}{" "}
                            <Badge
                              value={
                                r.observed
                                  ? r.observed + " observed"
                                  : r.rule
                                    ? "Rule enabled"
                                    : "Uncovered"
                              }
                            />
                          </summary>
                          <div className="stack pad">
                            {r.rule && <Link to="/rules">{r.rule.title}</Link>}
                            <Link to={"/alerts?technique=" + r.id}>
                              Related alerts
                            </Link>
                            <Link to={"/events?technique=" + r.id}>
                              Supporting events
                            </Link>
                            <a href={r.url} rel="noreferrer" target="_blank">
                              MITRE reference ↗
                            </a>
                          </div>
                        </details>
                      ))}
                  </Panel>
                ))}
            </div>
          ) : (
            <Empty />
          );
        }}
      </Load>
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
