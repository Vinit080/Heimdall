import Brand from "./Brand";
import Public from "./public/Public";
import Investigations from "./soc/Investigations";
import "./soc/console.css";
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
  Bell,
  Hexagon,
  Logs,
  ScanSearch,
  ShieldCheck,
  Activity,
  PanelLeft,
  Search,
  Settings,
  Database,
  SquareTerminal,
  SearchCheck,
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
  NotificationCenter,
  Intake,
  Reports,
  Playbooks,
} from "./soc/Operations";
import { Workflow, FileText, Inbox, Compass } from "lucide-react";
import Overview from "./soc/Overview";
import Queue from "./soc/Queue";
import { SettingsPage, Rules, Sources } from "./soc/Admin";
import { FlaskConical } from "lucide-react";
const Lab = lazy(() => import("./soc/Lab"));
const Walkthrough = lazy(() => import("./Walkthrough"));
const Case = lazy(() => import("./soc/Case"));
type NavItem = [string, string, typeof Search];
const groups: [string, ...NavItem[]][] = [
  [
    "Operations",
    ["overview", "Overview", LayoutDashboard],
    ["alerts", "Alerts", Bell],
    ["incidents", "Incidents", Hexagon],
    ["investigations", "Investigations", SearchCheck],
    ["events", "Event Explorer", Logs],
    ["hunting", "Threat Hunting", ScanSearch],
  ],
  [
    "Intelligence",
    ["endpoints", "Endpoints", Monitor],
    ["intelligence", "Threat Intelligence", Radar],
    ["attack-matrix", "MITRE ATT&CK", Network],
    ["vulnerabilities", "Vulnerabilities", Bug],
    ["deception", "Deception", Radio],
    ["phishing", "Phishing Analysis", Mail],
  ],
  [
    "Response",
    ["playbooks", "Playbooks", Workflow],
    ["reports", "Reports", FileText],
    ["walkthrough", "Walkthrough", Compass],
    ["demo-lab", "Demo Lab", FlaskConical],
  ],
  [
    "Administration",
    ["tickets", "Support Intake", Inbox],
    ["sources", "Data Sources", Database],
    ["rules", "Detection Rules", ShieldCheck],
    ["audit", "Audit Logs", SquareTerminal],
    ["health", "System Health", Activity],
    ["settings", "Settings", Settings],
  ],
];
const redirects: Record<string, string> = {
  dashboard: "overview",
  cases: "incidents",
  register: "login",
  "intelligence/iocs": "intelligence",
  "intelligence/mitre": "attack-matrix",
  "intelligence/honeypot": "deception",
  "intelligence/fleet": "endpoints",
  "settings/admin": "settings",
  "settings/api-keys": "sources",
  "settings/integrations": "sources",
  profile: "settings",
};
const loginForms = {
  login: ["Analyst sign in", "Sign in"],
  request: ["Request console access", "Submit request"],
  activate: ["Activate access", "Save password"],
  mfa: ["Verify your identity", "Verify"],
};
function Login({ demo }: { demo: boolean }) {
  const [mode, setMode] = useState<keyof typeof loginForms>("login"),
    [notice, setNotice] = useState(""),
    [challenge, setChallenge] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const grant = mode === "activate";
  const [title, submit] = loginForms[mode];
  function changeForm(next: keyof typeof loginForms) {
    setMode(next);
    setChallenge("");
    setError("");
    setNotice("");
  }
  return (
    <main className="login">
      <div className="panel stack">
        <Brand />
        <small>
          {demo ? "ISOLATED DEMO LAB" : "UNIFIED SECURITY OPERATIONS"}
        </small>
        <h1>{title}</h1>
        <form
          key={mode}
          className="stack"
          onSubmit={async (e) => {
            e.preventDefault();
            const data = values(e.currentTarget);
            setBusy(true);
            setError("");
            setNotice("");
            try {
              if (mode === "request") {
                const result = await api("/access-requests", "POST", data);
                setMode("login");
                setNotice(result.message);
                return;
              }
              if (grant) {
                await api("/accept", "POST", data);
                setMode("login");
                setNotice("Access updated. Sign in to continue.");
                return;
              }
              const result = await api(
                challenge ? "/auth/login/mfa" : "/auth/login",
                "POST",
                data,
                challenge,
              );
              if (result.mfa_required) {
                setMode("mfa");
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
          {mode === "request" ? (
            <>
              <p>
                An admin must approve access to operational data. If approved,
                your admin will share a one-time invitation code.
              </p>
              <label>
                Work email
                <input
                  name="email"
                  type="email"
                  autoComplete="email"
                  maxLength={120}
                  required
                />
              </label>
            </>
          ) : challenge ? (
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
          {notice && <p role="status">{notice}</p>}
          <button className="primary" disabled={busy}>
            {busy ? "Checking…" : submit}
            <ChevronRight />
          </button>
        </form>
        <button
          className="plain"
          disabled={busy}
          onClick={() => changeForm(mode === "login" ? "activate" : "login")}
        >
          {mode !== "login"
            ? "Back to sign in"
            : "Use an invitation or reset code"}
        </button>
        {!demo && mode === "login" && (
          <button disabled={busy} onClick={() => changeForm("request")}>
            Request console access
          </button>
        )}
        <small>
          <Link to="/walkthrough">Application Walkthrough</Link> · Architecture
          &amp; guide
        </small>
      </div>
    </main>
  );
}

function SOCSidebar({ menu, close }: { menu: NavItem[]; close: () => void }) {
  const navItem = ([path, label, Icon]: NavItem) => (
    <NavLink
      key={path}
      aria-label={label}
      title={label}
      to={"/" + path}
      onClick={close}
    >
      <Icon />
      <span>{label}</span>
    </NavLink>
  );
  const atBottom = groups.at(-1)!.slice(1) as NavItem[];
  return (
    <aside>
      <Brand consoleMode />
      <button className="mobile" aria-label="Close navigation" onClick={close}>
        <X />
      </button>
      <nav aria-label="Console">
        <div>
          {menu.filter((item) => !atBottom.includes(item)).map(navItem)}
        </div>
        <div>{menu.filter((item) => atBottom.includes(item)).map(navItem)}</div>
      </nav>
    </aside>
  );
}
function SOCTopbar({
  title,
  toggle,
  expand,
  search,
  zone,
  setZone,
  demo,
  user,
}: {
  title: string;
  toggle: () => void;
  expand: () => void;
  search: () => void;
  zone: string;
  setZone: (v: string) => void;
  demo: boolean;
  user: RecordData;
}) {
  const [profile, set] = useState(false);
  return (
    <header>
      <button className="mobile plain" aria-label="Navigation" onClick={expand}>
        <Menu />
      </button>
      <button className="desktop plain" title="Toggle sidebar" onClick={toggle}>
        <PanelLeft />
      </button>
      {title !== "Overview" && (
        <span className="crumb">
          Workspace <ChevronRight />
          {title}
        </span>
      )}
      <button
        className="search"
        title="Search workspace"
        aria-keyshortcuts="Control+k Meta+k"
        onClick={search}
      >
        <Search />
        <span>Search events, IPs, hashes, incidents...</span>
        <kbd>{navigator.platform.includes("Mac") ? "⌘" : "Ctrl"} K</kbd>
      </button>
      <small className="env">{demo ? "Demo lab" : "Operational"}</small>
      <NotificationCenter />
      <button
        className="avatar"
        title={user.username}
        aria-label={"Profile " + user.username.slice(0, 2).toUpperCase()}
        onClick={() => set(true)}
      >
        {user.username.slice(0, 2).toUpperCase()}
      </button>
      {profile && (
        <Dialog title={user.username} close={() => set(false)}>
          <p>{user.role}</p>
          <label>
            Timezone
            <select
              value={zone}
              onChange={(e) => {
                setZone(e.target.value);
                localStorage.setItem("zone", e.target.value);
              }}
            >
              <Options items={["UTC", "Local"]} />
            </select>
          </label>
          <Link to="/settings" onClick={() => set(false)}>
            Settings
          </Link>
          <button onClick={() => api("/auth/logout", "POST").finally(signout)}>
            <LogOut /> Sign out
          </button>
        </Dialog>
      )}
    </header>
  );
}
function CommandPalette({
  menu,
  auditor,
  close,
}: {
  menu: NavItem[];
  auditor: boolean;
  close: () => void;
}) {
  const nav = useNavigate(),
    [q, setQ] = useState("");
  return (
    <Dialog title="Search workspace" close={() => close()}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          close();
          nav(
            (auditor || /^inc-\d+$/i.test(q)
              ? "/incidents"
              : /^al-\d+$/i.test(q)
                ? "/alerts"
                : "/events") +
              (/^(inc|al|ev)-\d+$/i.test(q)
                ? "?id=" + q.split("-")[1]
                : "?q=" + encodeURIComponent(q)),
          );
        }}
      >
        <input
          autoFocus
          aria-label="Search records or pages"
          placeholder="Search entities or jump to a page"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </form>
      {q && <small>Press Enter to search records</small>}
      {menu
        .filter(([, label]) => label.toLowerCase().includes(q.toLowerCase()))
        .map(([path, label, Icon]) => (
          <Link key={path} to={"/" + path} onClick={() => close()}>
            <Icon /> {label}
          </Link>
        ))}
    </Dialog>
  );
}
function Shell({ user, demo }: { user: RecordData; demo: boolean }) {
  const { pathname } = useLocation();
  const [collapsed, collapse] = useState(
      localStorage.getItem("fold") === "true",
    ),
    [mobile, open] = useState(false),
    [palette, show] = useState(false);
  const [zone, setZone] = useState(localStorage.getItem("zone") || "UTC");
  const admin = user.role === "Admin",
    manager = admin || user.role === "SOC Manager",
    investigate = manager || user.role === "Tier 2 Analyst",
    read = ["Auditor", "Demo Viewer"].includes(user.role);
  const allow = (path: string) =>
    user.role === "Auditor"
      ? ["incidents", "reports", "settings", "audit", "walkthrough"].includes(
          path,
        )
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
    localStorage.setItem("fold", String(collapsed));
  }, [collapsed]);
  useEffect(() => {
    const handle = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        show(true);
      }
      if (e.key === "Escape") open(false);
    };
    const desktop = window.matchMedia("(min-width:961px)");
    const reset = () => open(false);
    desktop.addEventListener("change", reset);
    window.addEventListener("keydown", handle);
    return () => {
      window.removeEventListener("keydown", handle);
      desktop.removeEventListener("change", reset);
    };
  }, []);
  useEffect(() => {
    open(false);
    show(false);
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
        {mobile && (
          <button
            aria-label="Dismiss navigation"
            className="scrim"
            onClick={() => open(false)}
          />
        )}
        <SOCSidebar menu={menu} close={() => open(false)} />
        <div className="work" inert={mobile}>
          <SOCTopbar
            title={title}
            toggle={() => collapse(!collapsed)}
            expand={() => open(true)}
            search={() => show(true)}
            zone={zone}
            setZone={setZone}
            demo={demo}
            user={user}
          />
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
                  <Route
                    path="walkthrough"
                    element={<Walkthrough inConsole />}
                  />
                  {demo && <Route path="demo-lab" element={<Lab />} />}
                  <Route path="investigations" element={<Investigations />} />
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
          <CommandPalette
            menu={menu}
            auditor={user.role === "Auditor"}
            close={() => show(false)}
          />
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
function Private() {
  const env = useData("/environment");
  return <Load query={env}>{(d) => <Session demo={d.demo} />}</Load>;
}
const publicPaths = [
  "/",
  "/team",
  "/platform",
  "/architecture",
  "/research",
  "/documentation",
  "/demo-guide",
];
function Start() {
  const { pathname } = useLocation();
  if (
    window.location.hostname.startsWith("support.") ||
    pathname === "/support"
  )
    return <Support />;
  if (
    ["/live-demo", "/demo", "/preview"].includes(pathname) ||
    (pathname === "/walkthrough" && !token())
  )
    return (
      <Suspense fallback={<main>Loading walkthrough…</main>}>
        <Walkthrough />
      </Suspense>
    );
  return publicPaths.includes(pathname) ? <Public /> : <Private />;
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
