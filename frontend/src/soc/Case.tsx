import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Brief } from "./Operations";
import { Assign, EventList } from "./Queue";
import {
  Time,
  Technical,
  Load,
  Panel,
  Badge,
  Options,
  severities,
  stages,
  useAction,
  useData,
  useSoc,
  values,
  type RecordData,
} from "./shared";

export default function Case() {
  const { id } = useParams(),
    path = "/incidents/" + id,
    query = useData(path),
    { manager, investigate, user } = useSoc(),
    { run, feedback } = useAction();
  const [tab, show] = useState("Overview");
  return (
    <Load query={query}>
      {(d) => {
        const patch = (data: RecordData) => run(path, data, "PATCH");
        const next = stages[stages.indexOf(d.status) + 1],
          can = investigate && !["Closed", "Merged"].includes(d.status);
        const timeline = [
          ...d.history,
          ...d.events.map((e: RecordData) => ({
            ...e,
            created: e.observed,
            kind: "Event EV-" + e.id,
            text: e.action + " · " + e.entity,
          })),
          ...d.alerts.map((a: RecordData) => ({
            ...a,
            kind: "Alert AL-" + a.id,
            text: a.title,
          })),
        ].sort((a, b) => a.created.localeCompare(b.created));
        const nodes = new Set<string>();
        for (const e of d.events)
          for (const k of ["host", "user", "src", "dst", "indicator"])
            if (e[k]) nodes.add(e[k]);
        return (
          <div className="stack">
            <Link to="/incidents">← Incidents / INC-{id}</Link>
            <div className="pageHead">
              <h1>{d.title}</h1>
              <div className="row">
                <Badge value={d.severity} />
                <Badge value={d.status} />
                {d.priority}
                <button
                  onClick={() =>
                    run(
                      "/reports/incidents/" + id + "?format=pdf",
                      undefined,
                      "download",
                    )
                  }
                >
                  Download PDF
                </button>
              </div>
            </div>
            <div className="stages">
              {stages.map((s, i) => (
                <span
                  key={s}
                  className={i <= stages.indexOf(d.status) ? "done" : ""}
                >
                  {s}
                </span>
              ))}
            </div>
            <div className="row">
              {can && (
                <>
                  <button
                    className="primary"
                    onClick={() => {
                      if (next === "Closed") {
                        const resolution = prompt(
                          "Resolution summary and lessons learned",
                        );
                        if (resolution) patch({ status: next, resolution });
                      } else patch({ status: next });
                    }}
                  >
                    Move to {next}
                  </button>
                  <select
                    aria-label="Incident severity"
                    value={d.severity}
                    onChange={(e) => patch({ severity: e.target.value })}
                  >
                    <Options items={severities} />
                  </select>
                  {manager && (
                    <>
                      <Assign path={path} />
                      <button
                        onClick={() => {
                          const merge = Number(
                            prompt("Incident number to merge into this one"),
                          );
                          if (
                            merge &&
                            confirm(
                              "Transfer its alerts and preserve its original evidence?",
                            )
                          )
                            patch({ merge });
                        }}
                      >
                        Merge
                      </button>
                    </>
                  )}
                </>
              )}
              {d.status === "Closed" && investigate && (
                <button
                  onClick={() => {
                    const reason = prompt("Why reopen this incident?");
                    if (reason) patch({ status: "Investigating", reason });
                  }}
                >
                  Reopen
                </button>
              )}
              {d.merged_into && (
                <Link to={"/incidents/" + d.merged_into}>
                  Merged into #{d.merged_into}
                </Link>
              )}
            </div>
            {feedback}
            <div className="tabs">
              {[
                "Overview",
                "Timeline",
                "Evidence",
                "Affected assets",
                "Related alerts",
                "Threat intelligence",
                "ATT&CK mapping",
                "Response actions",
                "Analyst notes",
                "Activity history",
              ].map((t) => (
                <button
                  key={t}
                  aria-pressed={tab === t}
                  onClick={() => show(t)}
                >
                  {t}
                </button>
              ))}
            </div>
            {tab === "Overview" ? (
              <div className="split">
                <Panel title="Investigation">
                  <div className="stack pad">
                    <p>{d.description}</p>
                    <div className="row">
                      <Time value={d.created} />
                      <Badge value={d.assignee || "Unassigned"} />
                      <code>{d.category}</code>
                    </div>
                    {d.resolution && (
                      <div className="callout">
                        Resolution · {d.resolution} <Time value={d.closed} />
                      </div>
                    )}
                    {investigate && <Brief id={id!} />}
                    <h3>Evidence relationships</h3>
                    <div className="tree">
                      <b>INC-{id}</b>
                      {d.alerts.map((a: RecordData) => (
                        <div key={a.id}>
                          <b>
                            AL-{a.id} · {a.title}
                          </b>
                          {d.events
                            .filter((e: RecordData) => e.alerts?.includes(a.id))
                            .map((e: RecordData) => (
                              <div key={e.id}>
                                <code>EV-{e.id}</code> →{" "}
                                {[
                                  e.host,
                                  e.user,
                                  e.src,
                                  e.dst,
                                  e.details.file,
                                  e.indicator,
                                ]
                                  .filter(Boolean)
                                  .join(" · ")}
                              </div>
                            ))}
                        </div>
                      ))}
                    </div>
                  </div>
                </Panel>
                <Panel title="Investigation checklist">
                  <div className="pad stack">
                    {[
                      "Evidence reviewed",
                      "Scope confirmed",
                      "Recovery verified",
                    ].map((c) => (
                      <label key={c}>
                        <input
                          type="checkbox"
                          disabled={!can}
                          checked={d.checklist.includes(c)}
                          onChange={(e) =>
                            patch({
                              checklist: e.target.checked
                                ? [...d.checklist, c]
                                : d.checklist.filter((v: string) => v !== c),
                            })
                          }
                        />
                        {c}
                      </label>
                    ))}
                    <small>Review evidence before closure.</small>
                  </div>
                </Panel>
              </div>
            ) : (
              <Panel title={tab}>
                <div className="stack pad">
                  {tab === "Evidence" ? (
                    <>
                      {can && (
                        <label className="upload">
                          Attach text evidence
                          <input
                            type="file"
                            accept=".txt,.log,.csv,.json"
                            onChange={(e) => {
                              if (e.target.files?.length) {
                                const f = new FormData();
                                f.append("file", e.target.files[0]);
                                run(path + "/evidence", f);
                                e.target.value = "";
                              }
                            }}
                          />
                        </label>
                      )}
                      {d.evidence.map((e: RecordData) => (
                        <div key={e.id}>
                          <button
                            disabled={!investigate}
                            onClick={() =>
                              run("/evidence/" + e.id, undefined, "download")
                            }
                          >
                            {e.name}
                          </button>{" "}
                          · {e.actor} · <Time value={e.created} />
                          <Technical value={e.sha256} />
                        </div>
                      ))}
                      <EventList rows={d.events} />
                    </>
                  ) : tab === "Related alerts" || tab === "ATT&CK mapping" ? (
                    d.alerts.map((a: RecordData) => (
                      <div key={a.id}>
                        AL-{a.id} · {a.title} ·{" "}
                        {a.rule.technique || "No mapping"}{" "}
                        {user.role !== "Auditor" && (
                          <Link
                            to={
                              tab === "Related alerts"
                                ? "/alerts/" + a.id
                                : "/attack-matrix?q=" + (a.rule.technique || "")
                            }
                          >
                            Inspect →
                          </Link>
                        )}
                      </div>
                    ))
                  ) : tab === "Affected assets" ||
                    tab === "Threat intelligence" ? (
                    <>
                      {!nodes.size && <p>No observed entities</p>}
                      {[...nodes].map((n) => (
                        <div key={n}>
                          <code>{n}</code>{" "}
                          {user.role !== "Auditor" && (
                            <Link
                              to={
                                (tab === "Affected assets"
                                  ? "/events"
                                  : "/intelligence") +
                                "?q=" +
                                encodeURIComponent(n)
                              }
                            >
                              Investigate →
                            </Link>
                          )}
                        </div>
                      ))}
                    </>
                  ) : tab === "Response actions" ? (
                    <>
                      {user.role !== "Auditor" && (
                        <Link to={"/playbooks?incident_id=" + id}>
                          Review simulated response requests →
                        </Link>
                      )}
                      {d.history
                        .filter((h: RecordData) =>
                          /approval|response/i.test(h.kind),
                        )
                        .map((h: RecordData) => (
                          <p key={h.id}>
                            {h.kind} · {h.text}
                          </p>
                        ))}
                    </>
                  ) : (
                    <>
                      {tab === "Analyst notes" && can && (
                        <form
                          className="row"
                          onSubmit={(e) => {
                            e.preventDefault();
                            const f = e.currentTarget;
                            run(path, values(f), "PATCH", () => f.reset());
                          }}
                        >
                          <input
                            className="grow"
                            required
                            name="note"
                            placeholder="Document findings and references"
                          />
                          <button>Add note</button>
                        </form>
                      )}
                      {(tab === "Timeline" ? timeline : d.history)
                        .filter(
                          (h: RecordData) =>
                            tab !== "Analyst notes" || h.kind === "Note",
                        )
                        .map((h: RecordData, index: number) => (
                          <div className="entry" key={index}>
                            <Time value={h.created} /> · {h.actor || "Sensor"} ·{" "}
                            {h.kind}
                            <p>{h.text}</p>
                          </div>
                        ))}
                      {tab === "Analyst notes" &&
                        !d.history.some(
                          (h: RecordData) => h.kind === "Note",
                        ) && <p>No notes yet</p>}
                    </>
                  )}
                </div>
              </Panel>
            )}
          </div>
        );
      }}
    </Load>
  );
}
