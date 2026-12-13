import { Link, useSearchParams } from "react-router-dom";
import { Clock3, CircleDot } from "lucide-react";
import {
  Badge,
  Empty,
  Load,
  Panel,
  ChartPanel,
  severities,
  useData,
  useSoc,
  type RecordData,
} from "./shared";
function MetricCard({
  title,
  value,
  to,
  children,
}: {
  title: string;
  value: number | string;
  to: string;
  children: React.ReactNode;
}) {
  return (
    <Link className="panel metric" to={to}>
      <div>{title}</div>
      <strong>{value.toLocaleString()}</strong>
      <small>{children}</small>
    </Link>
  );
}
function ActivityChart({ data, hours }: { data: RecordData[]; hours: number }) {
  const { zone } = useSoc();
  const peak = Math.max(...data.map((b) => b.count));
  if (!peak) return <Empty text="No events in this range" />;
  const max = Math.ceil(peak / 4) * 4;
  const label = (date: string) =>
    new Date(date).toLocaleString("en-GB", {
      timeZone: zone === "UTC" ? "UTC" : undefined,
      ...(hours > 24
        ? {
            day: "numeric",
            month: "short",
            ...(hours > 8760 ? { year: "2-digit" } : {}),
          }
        : { hour: "2-digit", minute: "2-digit" }),
    });
  return (
    <div className="plot">
      <div className="axis">
        {[4, 3, 2, 1, 0].map((n) => (
          <span key={n}>
            {((n * max) / 4).toLocaleString("en", { notation: "compact" })}
          </span>
        ))}
      </div>
      <div className="bars">
        {data.map((b, i) => (
          <Link
            key={b.start}
            aria-label={b.count + " events from " + b.start}
            to={
              "/events?" + new URLSearchParams({ start: b.start, end: b.end })
            }
          >
            <i style={{ height: (100 * b.count) / max + "%" }} />
            <span className="tip">
              {label(b.start)} – {label(b.end)} · {zone}
              <br />
              {b.count.toLocaleString()} events
            </span>
            {i % 4 === 0 && <span className="tick">{label(b.start)}</span>}
          </Link>
        ))}
      </div>
    </div>
  );
}
function Distribution({
  severity,
  range,
}: {
  severity: Record<string, number>;
  range: string;
}) {
  const total = Object.values(severity).reduce((a, b) => a + b, 0);
  const levels = severities.filter((s) => s !== "Info" || severity.Info);
  let offset = 0;
  const stops = levels.map((s) => {
    const start = offset;
    offset += ((severity[s] || 0) * 100) / (total || 1);
    return "var(--" + s.toLowerCase() + ") " + start + "% " + offset + "%";
  });
  return (
    <div className="donutLayout">
      <Link
        className="ring"
        to={"/alerts" + range}
        style={{
          background: total
            ? "conic-gradient(" + stops.join(",") + ")"
            : "var(--line)",
        }}
      >
        <span>
          <strong>{total.toLocaleString()}</strong>Alerts
        </span>
      </Link>
      <div className="legend">
        {levels.map((s) => (
          <Link key={s} to={"/alerts" + range + "&severity=" + s}>
            <i style={{ background: "var(--" + s.toLowerCase() + ")" }} />
            {s}
            <span>
              {severity[s] || 0} (
              {total ? Math.round(((severity[s] || 0) * 100) / total) : 0}%)
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
function updated(time: string) {
  const min = Math.max(0, Math.floor((Date.now() - Date.parse(time)) / 60000));
  return (
    <time title={time} dateTime={time}>
      {min < 1
        ? "Now"
        : (min < 60
            ? min + "m"
            : min < 1440
              ? Math.floor(min / 60) + "h"
              : Math.floor(min / 1440) + "d") + " ago"}
    </time>
  );
}
export default function Overview() {
  const [params, set] = useSearchParams(),
    hours = params.get("hours") || "24",
    range = "?hours=" + encodeURIComponent(hours),
    query = useData("/overview" + range),
    sources = useData("/sources");
  return (
    <div className="stack overview">
      <div className="pageHead">
        <div>
          <h1>Operations Overview</h1>
          <p>
            Real-time security posture, active threats and operational health.
          </p>
        </div>
        <select
          value={hours}
          aria-label="Time window"
          onChange={(e) => set({ hours: e.target.value })}
        >
          {Object.entries({
            1: "Last Hour",
            24: "Last 24 Hours",
            168: "Last 7 Days",
            720: "Last 30 Days",
            87600: "Last 10 Years",
          }).map(([v, label]) => (
            <option key={v} value={v}>
              {label}
            </option>
          ))}
        </select>
      </div>
      <Load query={query}>
        {(d) => {
          const rules = Object.entries<number>(d.rules).sort(
            (a, b) => b[1] - a[1],
          );
          const critical = d.severity.Critical || 0;
          return (
            <>
              <div className="metrics">
                <MetricCard
                  title="Active Incidents"
                  value={d.incidents}
                  to={"/incidents" + range + "&active=1"}
                >
                  Opened in range
                </MetricCard>
                <MetricCard
                  title="Critical Alerts"
                  value={critical}
                  to={"/alerts" + range + "&severity=Critical"}
                >
                  <span className={critical ? "urgent" : ""}>
                    {d.urgent} active high or critical
                  </span>
                </MetricCard>
                <MetricCard
                  title="Endpoints Online"
                  value={d.online + " / " + d.endpoints}
                  to="/endpoints"
                >
                  {d.endpoints ? (
                    <span className={d.online === d.endpoints ? "healthy" : ""}>
                      <CircleDot /> {Math.round((100 * d.online) / d.endpoints)}
                      % online
                    </span>
                  ) : (
                    "No enrolled endpoints"
                  )}
                </MetricCard>
                <MetricCard
                  title="Events Processed"
                  value={d.events}
                  to={"/events" + range}
                >
                  <Clock3 />{" "}
                  {(d.events / (Number(hours) * 60)).toLocaleString("en", {
                    maximumSignificantDigits: 3,
                  })}{" "}
                  events/min
                </MetricCard>
              </div>
              <div className="chartPair">
                <ChartPanel title="Security Event Activity">
                  <ActivityChart data={d.timeline} hours={Number(hours)} />
                </ChartPanel>
                <ChartPanel title="Alert Distribution">
                  <Distribution severity={d.severity} range={range} />
                </ChartPanel>
              </div>
              <div className="bottomPair">
                <Panel
                  title="Recent Incidents"
                  to={"/incidents" + range}
                  link="View All"
                >
                  {!d.recent.length ? (
                    <Empty text="No incidents opened in this range" />
                  ) : (
                    <div className="scroll">
                      <table>
                        <thead>
                          <tr>
                            {[
                              "ID",
                              "Title",
                              "Severity",
                              "Status",
                              "Updated",
                            ].map((t) => (
                              <th key={t}>{t}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {d.recent.map((i: RecordData) => (
                            <tr key={i.id}>
                              <td>
                                <Link to={"/incidents/" + i.id}>
                                  INC-{String(i.id).padStart(4, "0")}
                                </Link>
                              </td>
                              <td>
                                <Link title={i.title} to={"/incidents/" + i.id}>
                                  {i.title}
                                </Link>
                              </td>
                              <td>
                                <Badge value={i.severity} />
                              </td>
                              <td>
                                <Badge value={i.status} />
                              </td>
                              <td>{updated(i.updated)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </Panel>
                <Panel title="Top Detection Rules">
                  {rules.length ? (
                    <div className="ranked">
                      {rules.slice(0, 5).map(([k, n]) => (
                        <Link
                          key={k}
                          to={
                            "/alerts" +
                            range +
                            "&action=" +
                            encodeURIComponent(k)
                          }
                        >
                          <span>{d.rule_titles[k] || k}</span>
                          <b>{n}</b>
                          <i style={{ width: (n / rules[0][1]) * 100 + "%" }} />
                        </Link>
                      ))}
                    </div>
                  ) : (
                    <Empty text="No rules triggered" />
                  )}
                </Panel>
              </div>
              <details className="more">
                <summary>Queue, sources and handling times</summary>
                <div className="trio">
                  <Panel
                    title="Priority queue"
                    to={"/alerts" + range + "&active=1"}
                  >
                    <Link
                      className="line"
                      to={"/alerts" + range + "&active=1&unassigned=1"}
                    >
                      {d.unassigned} unassigned alerts
                    </Link>
                    {d.queue.map((a: RecordData) => (
                      <Link key={a.id} className="line" to={"/alerts/" + a.id}>
                        <Badge value={a.severity} />
                        <b>{a.title}</b>
                      </Link>
                    ))}
                  </Panel>
                  <Panel title="Source health" to="/sources">
                    <Load query={sources}>
                      {(rows) =>
                        rows.length ? (
                          rows.slice(0, 5).map((r: RecordData) => (
                            <Link
                              key={r.id}
                              className="line"
                              to={"/events?source_id=" + r.id}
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
                    {Object.entries(d.origins).map(([k, n]) => (
                      <Link
                        className="line"
                        key={k}
                        to={"/events" + range + "&provenance=" + k}
                      >
                        {k} · {String(n)}
                      </Link>
                    ))}
                  </Panel>
                  <Panel title="Handling time">
                    <div className="line">
                      Mean acknowledgement{" "}
                      {d.acknowledge == null
                        ? "—"
                        : Math.round(d.acknowledge) + " s"}
                    </div>
                    <div className="line">
                      Mean resolution{" "}
                      {d.resolve == null ? "—" : Math.round(d.resolve) + " s"}
                    </div>
                    <Link className="line" to="/vulnerabilities">
                      Open exposures {d.open_exposures}
                    </Link>
                    <div className="line">Rejected events {d.rejected}</div>
                  </Panel>
                </div>
              </details>
            </>
          );
        }}
      </Load>
    </div>
  );
}
