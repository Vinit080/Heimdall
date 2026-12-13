import { useSearchParams, Link } from "react-router-dom";
import {
  ArrowUpRight,
  Layers3,
  Siren,
  Logs,
  Monitor,
  ShieldAlert,
} from "lucide-react";
import {
  Badge,
  Empty,
  Load,
  Panel,
  severities,
  Time,
  useData,
  useSoc,
  type RecordData,
} from "./shared";

export default function Overview() {
  const [params, set] = useSearchParams(),
    hours = params.get("hours") || "24",
    range = "?hours=" + hours;
  const query = useData("/overview" + range),
    sources = useData("/sources"),
    { zone } = useSoc();
  return (
    <div className="stack">
      <div className="pageHead">
        <div>
          <h1>Operations overview</h1>
          <p>Security activity and investigation priorities</p>
        </div>
        <select
          value={hours}
          aria-label="Time window"
          onChange={(e) => set({ hours: e.target.value })}
        >
          <option value="1">Last hour</option>
          <option value="24">Last 24 hours</option>
          <option value="168">Last 7 days</option>
          <option value="720">Last 30 days</option>
          <option value="87600">Last 10 years</option>
        </select>
      </div>
      <Load query={query}>
        {(d) => {
          const max = Math.max(
              1,
              ...d.timeline.map((b: RecordData) => b.count),
            ),
            total = Object.values<number>(d.severity).reduce(
              (a, b) => a + b,
              0,
            );
          return (
            <>
              <div className="metrics">
                {[
                  [
                    "Events",
                    d.events,
                    "events" + range,
                    Logs,
                    d.eps + " avg / sec",
                  ],
                  [
                    "Active incidents",
                    d.incidents,
                    "incidents" + range + "&active=1",
                    Layers3,
                    "Opened in range",
                  ],
                  [
                    "Unassigned alerts",
                    d.unassigned,
                    "alerts" + range + "&active=1&unassigned=1",
                    Siren,
                    "Active queue",
                  ],
                  [
                    "High & critical",
                    d.urgent,
                    "alerts" + range + "&active=1&urgent=1",
                    ShieldAlert,
                    "Active alerts",
                  ],
                  [
                    "Endpoints online",
                    d.online + " / " + d.endpoints,
                    "endpoints",
                    Monitor,
                    "Current inventory",
                  ],
                ].map(([label, count, to, Icon, sub]: any) => (
                  <Link className="panel metric" key={label} to={"/" + to}>
                    <div>
                      <Icon />
                      {label}
                      <ArrowUpRight />
                    </div>
                    <strong>{count.toLocaleString()}</strong>
                    <small>{sub}</small>
                  </Link>
                ))}
              </div>
              <div className="split">
                <Panel
                  title="Event activity"
                  to={"/events" + range}
                  link="Explore"
                >
                  {d.events ? (
                    <div className="pad">
                      <div className="row">
                        {Object.entries(d.origins).map(([k, n]) => (
                          <Link
                            to={"/events" + range + "&provenance=" + k}
                            key={k}
                          >
                            {k} · {String(n)}
                          </Link>
                        ))}
                        <small>
                          Peak {max} / interval · {zone}
                        </small>
                      </div>
                      <div className="chart">
                        {d.timeline.map((b: RecordData) => (
                          <Link
                            key={b.start}
                            title={b.count + " events from " + b.start}
                            aria-label={b.count + " events from " + b.start}
                            to={
                              "/events?" +
                              new URLSearchParams({
                                start: b.start,
                                end: b.end,
                              })
                            }
                          >
                            <i
                              style={{ height: (100 * b.count) / max + "%" }}
                            />
                          </Link>
                        ))}
                      </div>
                      <div className="between">
                        <Time value={d.timeline[0].start} />
                        <Time value={d.timeline[23].end} />
                      </div>
                    </div>
                  ) : (
                    <Empty text="No events in this range" />
                  )}
                </Panel>
                <Panel title="Alert severity" to={"/alerts" + range}>
                  <div className="pad stack">
                    {severities.map((s) => (
                      <Link
                        className="distribution"
                        key={s}
                        to={"/alerts" + range + "&severity=" + s}
                      >
                        <Badge value={s} />
                        <meter
                          value={d.severity[s] || 0}
                          max={total || 1}
                          aria-label={s}
                        />
                        <b>{d.severity[s] || 0}</b>
                      </Link>
                    ))}
                  </div>
                </Panel>
              </div>
              <div className="split">
                <Panel
                  title="Priority queue"
                  to={"/alerts" + range + "&active=1"}
                >
                  {!d.queue.length && (
                    <Empty text="No active alerts in this range" />
                  )}
                  {d.queue.map((a: RecordData) => (
                    <Link
                      className="line"
                      key={a.id}
                      to={"/alerts/" + a.id + range + "&active=1"}
                    >
                      <Badge value={a.severity} />
                      <b>{a.title}</b>
                      <code>{a.entity}</code>
                      <Time value={a.last} />
                    </Link>
                  ))}
                </Panel>
                <Panel title="Recent incidents" to={"/incidents" + range}>
                  {!d.recent.length && <Empty />}
                  {d.recent.map((i: RecordData) => (
                    <Link className="line" key={i.id} to={"/incidents/" + i.id}>
                      <code>#{i.id}</code>
                      <b>{i.title}</b>
                      <Badge value={i.status} />
                    </Link>
                  ))}
                </Panel>
              </div>
              <div className="trio">
                <Panel title="Top rules" to="/rules">
                  {!Object.keys(d.rules).length && <Empty />}
                  {Object.entries(d.rules).map(([k, n]) => (
                    <Link
                      key={k}
                      className="line"
                      to={"/alerts" + range + "&action=" + k}
                    >
                      <code>{k}</code>
                      {String(n)}
                    </Link>
                  ))}
                </Panel>
                <Panel title="Source health" to="/sources">
                  <Load query={sources}>
                    {(rows) =>
                      rows.length ? (
                        rows.slice(0, 5).map((r: RecordData) => (
                          <Link
                            className="line"
                            to={"/events?source_id=" + r.id}
                            key={r.id}
                          >
                            {r.name}
                            <Badge value={r.status} />
                          </Link>
                        ))
                      ) : (
                        <Empty />
                      )
                    }
                  </Load>
                </Panel>
                <Panel title="Handling time">
                  <div className="line">
                    Mean acknowledgement{" "}
                    <b>
                      {d.acknowledge == null
                        ? "—"
                        : Math.round(d.acknowledge) + " s"}
                    </b>
                  </div>
                  <div className="line">
                    Mean resolution{" "}
                    <b>
                      {d.resolve == null ? "—" : Math.round(d.resolve) + " s"}
                    </b>
                  </div>
                  <Link className="line" to="/vulnerabilities">
                    Open exposures <b>{d.open_exposures}</b>
                  </Link>
                  <div className="line">
                    Rejected events <b>{d.rejected}</b>
                  </div>
                </Panel>
              </div>
            </>
          );
        }}
      </Load>
    </div>
  );
}
