import { lazy, Suspense, useState, useEffect } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  NavLink,
  Link,
  useNavigate,
  useLocation,
} from "react-router-dom";
import { QueryClientProvider } from "@tanstack/react-query";
import {
  LayoutDashboard,
  Siren,
  Layers3,
  Logs,
  ScanSearch,
  ShieldCheck,
  Activity,
  PanelLeft,
  Search,
  Settings,
  Database,
  SquareTerminal,
  UserCircle,
  LogOut,
  ChevronRight,
  Menu,
  X,
} from "lucide-react";
import {
  Context,
  Dialog,
  Load,
  Options,
  api,
  cache,
  token,
  signout,
  useData,
  values,
  type RecordData,
} from "./soc/shared";
import {
  Endpoints,
  Intel,
  Matrix,
  Vulnerabilities,
  Phishing,
} from "./soc/Security";
import { Radar, Network, Bug, Monitor, Mail, Radio } from "lucide-react";
import {
  Health,
  Support,
  Live,
  Intake,
  Reports,
  Playbooks,
} from "./soc/Operations";
import { Workflow, FileText, Inbox } from "lucide-react";
import Overview from "./soc/Overview";
import Queue from "./soc/Queue";
import { SettingsPage, Rules, Sources } from "./soc/Admin";
import { FlaskConical } from "lucide-react";
const Lab = lazy(() => import("./soc/Lab"));
const Case = lazy(() => import("./soc/Case"));
const groups = [
  [
    "Operations",
    ["overview", "Overview", LayoutDashboard],
    ["alerts", "Alert Center", Siren],
    ["incidents", "Incidents", Layers3],
    ["events", "Event Explorer", Logs],
    ["hunting", "Threat Hunting", ScanSearch],
    ["demo-lab", "Demo Lab", FlaskConical],
  ],
  [
    "Threat Intelligence",
    ["intelligence", "Intelligence Hub", Radar],
    ["attack-matrix", "MITRE ATT&CK", Network],
    ["vulnerabilities", "Vulnerabilities", Bug],
  ],
  [
    "Infrastructure",
    ["endpoints", "Endpoints", Monitor],
    ["deception", "Deception", Radio],
    ["phishing", "Phishing Analysis", Mail],
    ["sources", "Data Sources", Database],
  ],
  [
    "Response",
    ["playbooks", "Playbooks", Workflow],
    ["tickets", "Support Intake", Inbox],
    ["reports", "Reports", FileText],
  ],
  [
    "Administration",
    ["rules", "Detection Rules", ShieldCheck],
    ["audit", "Audit Logs", SquareTerminal],
    ["health", "System Health", Activity],
    ["settings", "Settings", Settings],
  ],
] as [string, ...[string, string, typeof Search][]][];
const redirects: Record<string, string> = {
  dashboard: "overview",
  cases: "incidents",
  register: "login",
  demo: "demo-lab",
  preview: "demo-lab",
  "intelligence/iocs": "intelligence",
  "intelligence/mitre": "attack-matrix",
  "intelligence/honeypot": "deception",
  "intelligence/fleet": "endpoints",
  "settings/admin": "settings",
  "settings/api-keys": "sources",
  "settings/integrations": "sources",
  profile: "settings",
};
function Brand() {
  return (
    <div className="brand">
      <img width="28" height="32" src="/favicon.svg" alt="" />
      <b>HEIMDALL</b>
    </div>
  );
}
function Login({ demo }: { demo: boolean }) {
  const [grant, setGrant] = useState(false),
    [challenge, setChallenge] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  return (
    <main className="login">
      <div className="panel stack">
        <Brand />
        <small>
          {demo ? "ISOLATED DEMO LAB" : "UNIFIED SECURITY OPERATIONS"}
        </small>
        <h1>
          {grant
            ? "Activate access"
            : challenge
              ? "Verify your identity"
              : "Analyst sign in"}
        </h1>
        <form
          className="stack"
          onSubmit={async (e) => {
            e.preventDefault();
            const data = values(e.currentTarget);
            setBusy(true);
            setError("");
            try {
              if (grant) {
                await api("/accept", "POST", data);
                setGrant(false);
                setError("Access updated. Sign in to continue.");
                return;
              }
              const result = await api(
                challenge ? "/auth/login/mfa" : "/auth/login",
                "POST",
                data,
                challenge,
              );
              if (result.mfa_required) {
                setChallenge(result.temp_token);
                return;
              }
              sessionStorage.setItem("access", result.access_token);
              location.replace(
                result.user.role === "Auditor"
                  ? "/incidents"
                  : demo
                    ? "/demo-lab"
                    : "/overview",
              );
            } catch (err) {
              setError((err as Error).message);
            } finally {
              setBusy(false);
            }
          }}
        >
          {challenge ? (
            <label>
              Authenticator code
              <input name="code" required inputMode="numeric" />
            </label>
          ) : (
            <>
              {grant && (
                <label>
                  Invitation or reset code
                  <input name="code" type="password" required />
                </label>
              )}
              <label>
                {grant ? "Username (optional for reset)" : "Username or email"}
                <input
                  required={!grant}
                  autoComplete="username"
                  name="username"
                />
              </label>
              <label>
                {grant ? "New password · 12–72 bytes" : "Password"}
                <input
                  required
                  type="password"
                  name="password"
                  autoComplete={grant ? "new-password" : "current-password"}
                />
              </label>
            </>
          )}
          {error && <p role="alert">{error}</p>}
          <button className="primary" disabled={busy}>
            {busy
              ? "Checking…"
              : grant
                ? "Save password"
                : challenge
                  ? "Verify"
                  : "Sign in"}{" "}
            <ChevronRight />
          </button>
        </form>
        <button
          className="plain"
          onClick={() => {
            setGrant(!grant && !challenge);
            setChallenge("");
            setError("");
          }}
        >
          {challenge || grant
            ? "Back to sign in"
            : "Use an invitation or reset code"}
        </button>
        <small>Detect. Investigate. Respond.</small>
      </div>
    </main>
  );
}
function Shell({ user, demo }: { user: RecordData; demo: boolean }) {
  const { pathname } = useLocation(),
    nav = useNavigate();
  const [collapsed, collapse] = useState(false),
    [mobile, open] = useState(false),
    [palette, show] = useState(false),
    [q, setQ] = useState("");
  const [zone, setZone] = useState(localStorage.getItem("zone") || "UTC");
  const admin = user.role === "Admin",
    manager = admin || user.role === "SOC Manager",
    investigate = manager || user.role === "Tier 2 Analyst",
    read = ["Auditor", "Demo Viewer"].includes(user.role);
  const allow = (path: string) =>
    user.role === "Auditor"
      ? ["incidents", "reports", "settings", "audit"].includes(path)
      : path === "audit" || path === "health"
        ? manager
        : path === "demo-lab"
          ? demo
          : true;
  const menu = groups
    .flatMap(([, ...items]) => items)
    .filter(([path]) => allow(path));
  const page = pathname.split("/")[1],
    title = menu.find(([p]) => page === p)?.[1] || "Workspace";
  useEffect(() => {
    const handle = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        show(true);
      }
      if (e.key === "Escape") open(false);
    };
    window.addEventListener("keydown", handle);
    return () => window.removeEventListener("keydown", handle);
  }, []);
  useEffect(() => {
    open(false);
    show(false);
    setQ("");
  }, [pathname]);
  const home = user.role === "Auditor" ? "/incidents" : "/overview";
  return (
    <Context.Provider
      value={{ user, demo, admin, manager, investigate, read, zone }}
    >
      <div
        className={
          "shell " + (collapsed ? "fold " : "") + (mobile ? "open" : "")
        }
      >
        <aside>
          <Brand />
          <button
            className="mobile"
            aria-label="Close navigation"
            onClick={() => open(false)}
          >
            <X />
          </button>
          <nav>
            {groups.map(
              ([heading, ...items]) =>
                items.some(([p]) => allow(p)) && (
                  <div key={heading}>
                    <small>{heading}</small>
                    {items.map(
                      ([path, label, Icon]) =>
                        allow(path) && (
                          <NavLink key={path} title={label} to={"/" + path}>
                            <Icon />
                            <span>{label}</span>
                          </NavLink>
                        ),
                    )}
                  </div>
                ),
            )}
          </nav>
          <div className="profile">
            <Link title={user.username} to="/settings">
              <UserCircle />
              <span>
                {user.username}
                <small>{user.role}</small>
              </span>
            </Link>
            <button
              title="Sign out"
              onClick={() => api("/auth/logout", "POST").finally(signout)}
            >
              <LogOut />
            </button>
          </div>
        </aside>
        <div className="work">
          <header>
            <button
              className="mobile"
              title="Navigation"
              onClick={() => open(true)}
            >
              <Menu />
            </button>
            <button
              className="desktop plain"
              title="Toggle sidebar"
              onClick={() => collapse(!collapsed)}
            >
              <PanelLeft />
            </button>
            <span className="crumb">
              Workspace <ChevronRight /> {title}
            </span>
            <button
              className="search"
              aria-label="Search"
              onClick={() => show(true)}
            >
              <Search />
              <span>Search workspace</span>
              <kbd>Ctrl K</kbd>
            </button>
            <Live />
            <small className="env">
              <Activity />
              {demo ? "Demo lab" : "Operational"}
            </small>
            <select
              title="Timezone"
              aria-label="Timezone"
              value={zone}
              onChange={(e) => {
                setZone(e.target.value);
                localStorage.setItem("zone", e.target.value);
              }}
            >
              <Options items={["UTC", "Local"]} />
            </select>
          </header>
          <main key={page} className="workspace">
            <Suspense fallback={<div className="skeleton">Loading…</div>}>
              {!allow(page) && page ? (
                <Navigate replace to={home} />
              ) : (
                <Routes>
                  <Route path="/" element={<Navigate replace to={home} />} />
                  <Route
                    path="/login"
                    element={<Navigate replace to={home} />}
                  />
                  {Object.entries(redirects).map(([old, path]) => (
                    <Route
                      key={old}
                      path={old}
                      element={<Navigate replace to={"/" + path} />}
                    />
                  ))}
                  <Route path="health" element={<Health />} />
                  <Route path="playbooks" element={<Playbooks />} />
                  <Route path="tickets" element={<Intake tickets />} />
                  <Route path="reports" element={<Reports />} />
                  <Route path="notifications" element={<Intake />} />
                  {demo && <Route path="demo-lab" element={<Lab />} />}
                  <Route path="overview" element={<Overview />} />
                  <Route path="rules" element={<Rules />} />
                  <Route path="sources" element={<Sources />} />
                  <Route path="settings" element={<SettingsPage />} />
                  <Route path="endpoints/:id?" element={<Endpoints />} />
                  <Route path="intelligence" element={<Intel />} />
                  <Route path="attack-matrix" element={<Matrix />} />
                  <Route path="vulnerabilities" element={<Vulnerabilities />} />
                  <Route path="phishing" element={<Phishing />} />
                  <Route
                    path="deception/:id?"
                    element={<Queue kind="deception" />}
                  />
                  <Route path="incidents/:id" element={<Case />} />
                  {["alerts", "incidents", "events", "hunting", "audit"].map(
                    (p) => (
                      <Route
                        key={p}
                        path={p + "/:id?"}
                        element={<Queue key={p} kind={p} />}
                      />
                    ),
                  )}
                  <Route path="*" element={<Navigate replace to={home} />} />
                </Routes>
              )}
            </Suspense>
          </main>
        </div>
        {palette && (
          <Dialog title="Search workspace" close={() => show(false)}>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                show(false);
                nav(
                  (user.role === "Auditor" ? "/incidents" : "/events") +
                    "?q=" +
                    encodeURIComponent(q),
                );
              }}
            >
              <input
                autoFocus
                placeholder="Search entities or jump to a page"
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
            </form>
            {q && <small>Press Enter to search records</small>}
            {menu
              .filter(([, label]) =>
                label.toLowerCase().includes(q.toLowerCase()),
              )
              .map(([path, label, Icon]) => (
                <Link key={path} to={"/" + path} onClick={() => show(false)}>
                  <Icon /> {label}
                </Link>
              ))}
          </Dialog>
        )}
      </div>
    </Context.Provider>
  );
}
function Session({ demo }: { demo: boolean }) {
  const me = useData(token() ? "/auth/me" : "");
  if (!token())
    return (
      <Routes>
        <Route path="/login" element={<Login demo={demo} />} />
        <Route path="*" element={<Navigate replace to="/login" />} />
      </Routes>
    );
  return <Load query={me}>{(user) => <Shell demo={demo} user={user} />}</Load>;
}
function Start() {
  const env = useData("/environment");
  if (
    window.location.hostname.startsWith("support.") ||
    window.location.pathname === "/support"
  )
    return <Support />;
  return <Load query={env}>{(d) => <Session demo={d.demo} />}</Load>;
}
export default function App() {
  return (
    <QueryClientProvider client={cache}>
      <BrowserRouter>
        <Start />
      </BrowserRouter>
    </QueryClientProvider>
  );
}
