import { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { Play, Pause, Presentation, RotateCcw } from "lucide-react";
import {
  Badge,
  Load,
  api,
  cache,
  useAction,
  useData,
  useSoc,
  type RecordData,
} from "./shared";

export default function Lab() {
  const query = useData("/demo-lab"),
    { investigate, admin } = useSoc(),
    { run, feedback } = useAction();
  const [active, select] = useState(""),
    [speed, rate] = useState(1),
    [present, mode] = useState(true),
    [error, warn] = useState("");
  const flight = useRef(false);
  useEffect(() => {
    if (!active || !query.data) return;
    const s = query.data.find((r: RecordData) => r.key === active);
    if (!s || s.progress >= s.total) return;
    const timer = setTimeout(async () => {
      if (flight.current) return;
      flight.current = true;
      try {
        await api("/demo-lab/" + active, "POST", { step: s.progress });
        await cache.invalidateQueries({ queryKey: ["/demo-lab"] });
        if (s.progress + 1 === s.total) {
          select("");
          void cache.invalidateQueries();
        }
      } catch (e) {
        warn((e as Error).message);
        select("");
      } finally {
        flight.current = false;
      }
    }, 1200 / speed);
    return () => clearTimeout(timer);
  }, [active, speed, query.data]);
  return (
    <div className="stack">
      <div className="pageHead">
        <div>
          <h1>Demo Lab</h1>
          <p>
            Isolated synthetic telemetry · local replay · simulated response
            only
          </p>
        </div>
        <div className="row">
          <button onClick={() => mode(!present)} aria-pressed={present}>
            <Presentation />
            {present ? "Hide guidance" : "Presentation mode"}
          </button>
          <select
            aria-label="Replay speed"
            value={speed}
            onChange={(e) => rate(Number(e.target.value))}
          >
            {[0.5, 1, 2, 4].map((n) => (
              <option key={n} value={n}>
                {n}×
              </option>
            ))}
          </select>
          {admin && (
            <button
              disabled={!!active}
              onClick={() => {
                if (
                  prompt(
                    "Delete only the demo workspace investigations, sources and rule edits. Type RESET DEMO",
                  ) === "RESET DEMO"
                )
                  run("/demo-lab", { confirm: "RESET DEMO" }, "DELETE", () => {
                    warn("");
                    cache.removeQueries({ type: "inactive" });
                  });
              }}
            >
              <RotateCcw />
              Reset lab
            </button>
          )}
        </div>
      </div>
      {feedback}
      {error && <p role="alert">{error}</p>}
      {present && (
        <div className="callout">
          <b>Walk through an investigation</b>
          <p>
            Start a replay. Inspect the resulting alert, create an incident, and
            review its evidence. Record findings and request a simulation from
            Response actions. Approve the dry run, advance through recovery,
            close with a summary and export the PDF.
          </p>
        </div>
      )}
      <Load query={query}>
        {(rows) => (
          <div className="lab">
            {rows.map((s: RecordData) => (
              <section className="panel stack pad" key={s.key}>
                <div className="between">
                  <small>
                    SCENARIO {s.key} · {s.host}
                  </small>
                  <Badge value={s.expected.severity} />
                </div>
                <h2>{s.title}</h2>
                {present && <p>{s.explanation}</p>}
                <code>
                  {s.action} · {s.expected.threshold} in {s.expected.window}s
                </code>
                <div className="row">
                  <progress
                    aria-label={s.title}
                    value={s.progress}
                    max={s.total}
                  />
                  <small>
                    {s.progress} / {s.total} events
                  </small>
                </div>
                <div className="row">
                  {s.progress === s.total ? (
                    s.alerts.length ? (
                      <>
                        <Link to={"/alerts/" + s.alerts[0]}>
                          Investigate AL-{s.alerts[0]} →
                        </Link>
                        {s.incident && (
                          <Link to={"/incidents/" + s.incident}>
                            INC-{s.incident}
                          </Link>
                        )}
                      </>
                    ) : (
                      <Link to="/rules">No matching alert · review rules</Link>
                    )
                  ) : investigate ? (
                    <button
                      className="primary"
                      disabled={!!active && active !== s.key}
                      onClick={() => {
                        warn("");
                        select(active ? "" : s.key);
                      }}
                    >
                      {active === s.key ? (
                        <>
                          <Pause />
                          Pause
                        </>
                      ) : (
                        <>
                          <Play />
                          {s.progress ? "Resume" : "Start scenario " + s.key}
                        </>
                      )}
                    </button>
                  ) : (
                    <small>Waiting for facilitator</small>
                  )}
                </div>
              </section>
            ))}
          </div>
        )}
      </Load>
    </div>
  );
}
