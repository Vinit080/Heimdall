import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Badge,
  Empty,
  Load,
  Options,
  Panel,
  Technical,
  Time,
  roles,
  severities,
  useAction,
  useData,
  useSoc,
  values,
  type RecordData,
} from "./shared";
export function Sources() {
  const query = useData("/sources"),
    { demo, admin, manager } = useSoc(),
    { run, feedback } = useAction(),
    [secret, set] = useState("");
  const quarantine = useData(manager ? "/quarantine" : "");
  return (
    <div className="stack">
      <h1>Data Sources</h1>
      {admin && !demo && (
        <form
          className="row"
          onSubmit={(e) => {
            e.preventDefault();
            run("/sources", values(e.currentTarget), "POST", (r) => set(r.key));
          }}
        >
          <input placeholder="Source name or hostname" required name="name" />
          <select name="kind" aria-label="Source type">
            <Options
              items={["webhook", "endpoint", "deception", "syslog", "firewall"]}
            />
          </select>
          <button className="primary">Enroll source</button>
        </form>
      )}
      {feedback}
      {secret && (
        <div className="callout">
          Save this key now. It is shown once. <Technical value={secret} />
          <button onClick={() => set("")}>Dismiss</button>
        </div>
      )}
      <Panel title="Registered sources">
        <Load query={query}>
          {(rows) =>
            rows.length ? (
              rows.map((r: RecordData) => (
                <div className="line" key={r.id}>
                  <Link to={"/events?source_id=" + r.id}>
                    #{r.id} {r.name}
                  </Link>
                  <code>{r.kind}</code>
                  <Badge value={r.status} />
                  <Time value={r.last_seen} />
                  <span>
                    {r.accepted} accepted · {r.rejected} rejected
                  </span>
                  {admin &&
                    !r.name.startsWith("@") &&
                    ["Rotate", "Revoke"].map((label) => (
                      <button
                        key={label}
                        onClick={() =>
                          confirm(label + " credentials for " + r.name + "?") &&
                          run(
                            "/sources/" + r.id,
                            { revoke: label === "Revoke" },
                            "PATCH",
                            (v) => set(v.key),
                          )
                        }
                      >
                        {label}
                      </button>
                    ))}
                </div>
              ))
            ) : (
              <Empty text="No sources enrolled" />
            )
          }
        </Load>
      </Panel>
      {manager && (
        <Panel title="Recent quarantine">
          <Load query={quarantine}>
            {(d) =>
              d.items.length ? (
                d.items.map((e: RecordData) => (
                  <div className="line" key={e.id}>
                    Source #{e.source_id} · {e.reason}
                    <Time value={e.created} />
                  </div>
                ))
              ) : (
                <Empty text="No rejected records" />
              )
            }
          </Load>
        </Panel>
      )}
    </div>
  );
}
function Rule({ r }: { r: RecordData }) {
  const { run, feedback } = useAction(),
    { admin } = useSoc(),
    [test, set] = useState<RecordData>();
  return (
    <details>
      <summary>
        <Badge value={r.severity} /> {r.title} · v{r.version} ·{" "}
        {r.enabled ? "Enabled" : "Disabled"} · {r.alerts} alerts
      </summary>
      <div className="stack pad">
        <Link to={"/events?action=" + r.action}>{r.action} → events</Link>
        <p>Group by source and entity. Consider {r.caveat.toLowerCase()}.</p>
        <form
          key={r.version}
          className="row"
          onSubmit={(e) => {
            e.preventDefault();
            const v = values(e.currentTarget);
            run(
              "/rules/" + r.action,
              {
                version: r.version,
                enabled: !!v.enabled,
                threshold: +v.threshold,
                window: +v.window,
                severity: v.severity,
              },
              "PATCH",
            );
          }}
        >
          <label>
            Threshold
            <input
              type="number"
              disabled={!admin}
              name="threshold"
              min="1"
              max="100"
              defaultValue={r.threshold}
            />
          </label>
          <label>
            Seconds
            <input
              type="number"
              disabled={!admin}
              name="window"
              min="1"
              max="86400"
              defaultValue={r.window}
            />
          </label>
          <select
            disabled={!admin}
            aria-label="Severity"
            name="severity"
            defaultValue={r.severity}
          >
            <Options items={severities} />
          </select>
          <label>
            <input
              type="checkbox"
              disabled={!admin}
              name="enabled"
              defaultChecked={r.enabled}
            />
            Enabled
          </label>
          {admin && <button>Save revision</button>}
        </form>
        <button
          onClick={() => run("/rules/" + r.action, undefined, "GET", set)}
        >
          Test historical windows
        </button>
        {feedback}
        {test && <pre>{JSON.stringify(test, null, 2)}</pre>}
      </div>
    </details>
  );
}
export function Rules() {
  const data = useData("/rules");
  return (
    <div className="stack">
      <h1>Detection Rules</h1>
      <Panel title="Event conditions">
        <Load query={data}>
          {(rows) => rows.map((r: RecordData) => <Rule key={r.action} r={r} />)}
        </Load>
      </Panel>
    </div>
  );
}
function AccessRequests() {
  const pending = useData("/access-requests"),
    { run, busy, feedback } = useAction(),
    [invite, setInvite] = useState<{ email: string; code: string }>();
  return (
    <Panel title="Console access requests">
      <div className="pad stack">
        {feedback}
        {invite && (
          <div className="callout stack">
            <p>
              Share this single-use code privately with {invite.email}. It
              expires in 30 minutes.
            </p>
            <div className="row">
              <Technical value={invite.code} />
              <button onClick={() => setInvite(undefined)}>Dismiss</button>
            </div>
          </div>
        )}
        <Load query={pending}>
          {(requests) =>
            requests.length ? (
              <>
                <p>
                  Verify each requester before approving. Showing up to 50
                  requests, oldest first.
                </p>
                {requests.map(({ id, email, created }: RecordData) => (
                  <form
                    key={id}
                    className="line"
                    onSubmit={(e) => {
                      e.preventDefault();
                      const { role } = values(e.currentTarget);
                      if (confirm("Invite " + email + " as " + role + "?"))
                        run(
                          "/access-requests/" + id + "/approve",
                          { role },
                          "POST",
                          ({ code }) => setInvite({ email, code }),
                        );
                    }}
                  >
                    <b>{email}</b>
                    <Time value={created} />
                    <select
                      name="role"
                      aria-label={"Role for " + email}
                      defaultValue="Tier 1 Analyst"
                    >
                      <Options
                        items={roles.filter((role) => role !== "Demo Viewer")}
                      />
                    </select>
                    <button className="primary" disabled={busy || !!invite}>
                      Approve
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        if (confirm("Deny access for " + email + "?"))
                          run("/access-requests/" + id, undefined, "DELETE");
                      }}
                    >
                      Deny
                    </button>
                  </form>
                ))}
              </>
            ) : (
              <p>No pending requests.</p>
            )
          }
        </Load>
      </div>
    </Panel>
  );
}
export function SettingsPage() {
  const { admin, demo, user } = useSoc(),
    { feedback, run } = useAction(),
    [secret, set] = useState(""),
    [mfa, setup] = useState("");
  const sessions = useData("/auth/sessions"),
    users = useData(admin ? "/users" : "");
  return (
    <div className="stack">
      <h1>Settings</h1>
      <Panel title="Workspace">
        <div className="row pad">
          {Object.entries({
            theme: ["dark", "light", "contrast", "system"],
            density: ["compact", "comfortable"],
          }).map(([k, items]) => (
            <label key={k}>
              {k}
              <select
                defaultValue={document.documentElement.dataset[k]}
                onChange={(e) => {
                  document.documentElement.dataset[k] = e.target.value;
                  localStorage.setItem(k, e.target.value);
                }}
              >
                <Options items={items} />
              </select>
            </label>
          ))}
        </div>
      </Panel>
      {feedback}
      {admin && !demo && <AccessRequests />}
      {admin && (
        <Panel title="Access management">
          <div className="stack pad">
            <form
              className="row"
              onSubmit={(e) => {
                e.preventDefault();
                const v = values(e.currentTarget);
                run("/grants", { ...v, reset: !!v.reset }, "POST", (r) =>
                  set(r.code),
                );
              }}
            >
              <input
                name="email"
                type="email"
                placeholder="Analyst email"
                required
              />
              <select
                aria-label="Role"
                name="role"
                defaultValue="Tier 1 Analyst"
              >
                <Options items={demo ? roles : roles.slice(0, -1)} />
              </select>
              <label>
                <input name="reset" type="checkbox" />
                Reset existing password
              </label>
              <button>Issue code</button>
            </form>
            {secret && (
              <div>
                Send privately · expires in 30 minutes{" "}
                <Technical value={secret} />
                <button onClick={() => set("")}>Dismiss</button>
              </div>
            )}
            <Load query={users}>
              {(rows) =>
                rows.map((u: RecordData) => (
                  <div className="line" key={u.id}>
                    {u.username}
                    <Badge value={u.role} />
                    {u.id !== user.id && (
                      <select
                        aria-label={"Role for " + u.username}
                        value={roles.includes(u.role) ? u.role : ""}
                        onChange={(e) =>
                          confirm(
                            "Change role and revoke sessions for " +
                              u.username +
                              "?",
                          ) &&
                          run(
                            "/users/" + u.id,
                            { role: e.target.value },
                            "PATCH",
                          )
                        }
                      >
                        <option value="" disabled>
                          Assign a role
                        </option>
                        <Options items={demo ? roles : roles.slice(0, -1)} />
                      </select>
                    )}
                    {u.id !== user.id && (
                      <button
                        onClick={() =>
                          confirm("Change access for " + u.username + "?") &&
                          run("/users/" + u.id, { active: !u.active }, "PATCH")
                        }
                      >
                        {u.active ? "Deactivate" : "Activate"}
                      </button>
                    )}
                  </div>
                ))
              }
            </Load>
          </div>
        </Panel>
      )}
      <Panel title="Authentication">
        <div className="stack pad">
          {user.totp_enabled ? (
            "Authenticator enabled"
          ) : mfa ? (
            <form
              className="row"
              onSubmit={(e) => {
                e.preventDefault();
                run("/auth/mfa/verify", values(e.currentTarget));
              }}
            >
              Authenticator secret <Technical value={mfa} />
              <input name="code" required placeholder="Six-digit code" />
              <button>Verify</button>
            </form>
          ) : (
            <button
              onClick={() =>
                run("/auth/mfa/setup", {}, "POST", (r) => setup(r.secret))
              }
            >
              Set up authenticator
            </button>
          )}
        </div>
        <Load query={sessions}>
          {(rows) =>
            rows.map((s: RecordData) => (
              <div key={s.id} className="line">
                <Time value={s.created_at} />
                <code>{s.ip_address}</code>
                {s.is_active ? (
                  <button
                    onClick={() =>
                      run("/auth/sessions/" + s.id, undefined, "DELETE")
                    }
                  >
                    Revoke session
                  </button>
                ) : (
                  "Revoked"
                )}
              </div>
            ))
          }
        </Load>
      </Panel>
    </div>
  );
}
