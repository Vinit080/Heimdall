import { Link, useSearchParams } from "react-router-dom";
import {
  Load,
  Panel,
  Empty,
  Time,
  Badge,
  useSoc,
  useData,
  type RecordData,
} from "./shared";
import { Brief } from "./Operations";
export default function Investigations() {
  const [params, set] = useSearchParams(),
    { investigate } = useSoc();
  const page = Number(params.get("page") || 1),
    query = useData("/incidents?active=1&size=12&page=" + page);
  const id = params.get("case") || query.data?.items[0]?.id,
    detail = useData(id ? "/incidents/" + id : "");
  return (
    <div className="stack">
      <div className="pageHead">
        <div>
          <h1>Investigations</h1>
          <p>Review evidence and next steps for active incidents.</p>
        </div>
        <Link to="/incidents">All incidents →</Link>
      </div>
      <Load query={query}>
        {(d) =>
          !d.total ? (
            <Empty text="No active cases. Escalate an alert to open an investigation." />
          ) : (
            <div className="split investigate">
              <Panel title="Active cases">
                {d.items.map((i: RecordData) => (
                  <button
                    className="line"
                    aria-pressed={String(id) === String(i.id)}
                    key={i.id}
                    onClick={() => set({ case: i.id, page: String(page) })}
                  >
                    <code>INC-{i.id}</code>
                    <b>{i.title}</b>
                    <Badge value={i.severity} />
                  </button>
                ))}
                {d.total > d.size && (
                  <div className="row pad">
                    {[-1, 1].map((n) => (
                      <button
                        key={n}
                        disabled={n < 0 ? page <= 1 : page * d.size >= d.total}
                        onClick={() => set({ page: String(page + n) })}
                      >
                        {n < 0 ? "Previous" : "Next"}
                      </button>
                    ))}
                  </div>
                )}
              </Panel>
              {!id ? (
                <Empty />
              ) : (
                <Load query={detail}>
                  {(i) => (
                    <Panel
                      title={i.title}
                      link="Open case"
                      to={"/incidents/" + i.id}
                    >
                      <div className="stack pad" key={i.id}>
                        <div className="row">
                          <Badge value={i.status} />
                          <Time value={i.created} />
                          {i.assignee || "Unassigned"}
                        </div>
                        <h3>Related detections</h3>
                        {i.alerts.map((a: RecordData) => (
                          <Link key={a.id} to={"/alerts/" + a.id}>
                            AL-{a.id} · {a.title} · Rule v{a.rule.version}
                          </Link>
                        ))}
                        <h3>Source evidence</h3>
                        {i.events.map((e: RecordData) => (
                          <Link key={e.id} to={"/events/" + e.id}>
                            <code>EV-{e.id}</code> · {e.action} ·{" "}
                            <Time value={e.observed} />
                          </Link>
                        ))}
                        {investigate && <Brief id={String(i.id)} />}
                      </div>
                    </Panel>
                  )}
                </Load>
              )}
            </div>
          )
        }
      </Load>
    </div>
  );
}
