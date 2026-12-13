import { useEffect, useState } from "react";
import { Link, NavLink, useLocation, useSearchParams } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  Check,
  Menu,
  X,
  Mail,
  ArrowDown,
} from "lucide-react";
import Brand from "../Brand";
import { Dialog, token, useData } from "../soc/shared";
import { people, features, flow, project } from "./content";
import "./public.css";

const pages = ["platform", "architecture", "research", "team", "documentation"];

function GitHub() {
  return (
    <a href={project} className="github" rel="noreferrer" target="_blank">
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor">
        <path d="M12 .4a12 12 0 0 0-3.8 23.4c.6.1.8-.3.8-.6v-2.3c-3.3.7-4-1.4-4-1.4-.6-1.4-1.4-1.8-1.4-1.8-1.1-.7.1-.7.1-.7 1.2.1 1.9 1.3 1.9 1.3 1 1.9 2.8 1.4 3.5 1.1.1-.8.4-1.4.8-1.7-2.7-.3-5.5-1.3-5.5-5.9 0-1.3.5-2.4 1.3-3.3-.1-.3-.5-1.6.1-3.2 0 0 1-.4 3.3 1.2a11.7 11.7 0 0 1 6 0C17.4 4.9 18.4 5.3 18.4 5.3c.7 1.6.3 2.9.1 3.2.8.9 1.3 2 1.3 3.3 0 4.6-2.8 5.6-5.5 5.9.5.4.9 1.2.9 2.3v3.2c0 .3.2.7.8.6A12 12 0 0 0 12 .4Z" />
      </svg>
      View on GitHub
    </a>
  );
}
function DemoLink({ short = false }: { short?: boolean }) {
  return (
    <Link className={"cta " + (short ? "outline" : "primary")} to="/walkthrough">
      {short ? (
        "Walkthrough"
      ) : (
        <>
          Explore Walkthrough <ArrowRight />
        </>
      )}
    </Link>
  );
}
function PublicHeader({ home }: { home: boolean }) {
  const [open, set] = useState(false);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") set(false);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  return (
    <header className={"mast " + (home ? "homeMast" : "")}>
      <div className="wrap mastRow">
        <Brand />
        <nav
          aria-label="Public"
          className={open ? "expanded" : ""}
          onClick={() => set(false)}
        >
          {pages.map((p, i) => (
            <NavLink to={"/" + p} key={p}>
              {p[0].toUpperCase() + p.slice(1)}
              {!i && <ChevronDown />}
            </NavLink>
          ))}
          <Link className="help" to="/support">
            Helpdesk <ArrowUpRight />
          </Link>
          <DemoLink short />
        </nav>
        <div className="headActions">
          {home && <DemoLink short />}
          <Link className="cta primary" to={token() ? "/overview" : "/login"}>
            Access Console <ArrowRight />
          </Link>
          <button
            className="menuToggle plain"
            aria-label="Toggle navigation"
            aria-expanded={open}
            onClick={() => set(!open)}
          >
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </div>
    </header>
  );
}
function PublicFooter() {
  return (
    <footer>
      <div className="wrap">
        <Brand />
        <div>
          <strong>Platform</strong>
          <Link to="/platform">Capabilities</Link>
          <Link to="/architecture">Architecture</Link>
          <Link to="/demo-guide">Demo guide</Link>
        </div>
        <div>
          <strong>Project</strong>
          <Link to="/team">Team</Link>
          <Link to="/research">Research</Link>
          <GitHub />
        </div>
        <div>
          <strong>Resources</strong>
          <Link to="/documentation">Documentation</Link>
          <Link to="/support">Helpdesk</Link>
          <Link to="/login">Analyst sign in</Link>
        </div>
      </div>
    </footer>
  );
}
function EarthHero() {
  return (
    <section className="hero">
      <div className="wrap">
        <div className="heroCopy">
          <div className="eyebrow">Intelligent Security Operations</div>
          <h1>
            Visibility beyond
            <br />
            the threat.
          </h1>
          <p>
            HEIMDALL is a unified security operations platform that combines
            real-time security telemetry, threat detection, intelligent
            investigation and coordinated incident response.
          </p>
          <div className="heroActions">
            <DemoLink />
            <Link to="/architecture" className="cta outline">
              Explore Architecture
            </Link>
            <GitHub />
          </div>
        </div>
      </div>
      <div className="earth" aria-hidden="true">
        <img src="/earth.webp" alt="" fetchPriority="high" />
        <svg
          viewBox="0 0 1000 560"
          preserveAspectRatio="none"
          fill="none"
          stroke="currentColor"
        >
          <defs>
            <pattern
              id="grid"
              width="56"
              height="50"
              patternUnits="userSpaceOnUse"
            >
              <path d="M0 50V0H56" opacity=".3" />
            </pattern>
            <linearGradient id="arc">
              <stop stopColor="white" stopOpacity=".05" />
              <stop offset=".47" stopColor="white" stopOpacity=".6" />
              <stop offset="1" stopColor="white" stopOpacity=".02" />
            </linearGradient>
          </defs>
          <path
            d="M115 550Q415 142 1000 120V560H115Z"
            fill="url(#grid)"
            stroke="none"
            opacity=".48"
          />
          <g stroke="url(#arc)">
            <path d="M74 520Q300 190 644 92T1030 174M98 499Q215 186 388 232Q519 271 644 382L840 550M666 550Q868 -105 1065 80" />
            <path d="M180 494L644 382H1000M644 382L456 565" />
          </g>
          <path d="M644 92V382M388 232V281M644 382H961" opacity=".42" />
          {[
            [388, 232],
            [644, 92],
            [644, 382],
          ].map(([x, y]) => (
            <g key={y} transform={"translate(" + x + " " + y + ")"}>
              <circle r="3.5" fill="white" />
              <path d="M-9 0H9M0 -10V10" opacity=".7" />
            </g>
          ))}
          <rect x="625" y="363" width="38" height="38" opacity=".7" />
        </svg>
      </div>
    </section>
  );
}
function CapabilityStrip() {
  return (
    <div className="strip">
      <div className="wrap">
        {[0, 1, 3, 2, 4, 5].map((i) => {
          const f = features[i];
          return (
            <Link to={"/platform?feature=" + f.id} key={f.id}>
              <f.icon />
              <h3>{f.label}</h3>
              <p>{f.short}</p>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
function Intro({
  label,
  title,
  desc,
  home = false,
}: {
  label: string;
  title: string;
  desc: string;
  home?: boolean;
}) {
  const Heading = home ? "h2" : "h1";
  return (
    <div className="intro">
      <div className="eyebrow">{label}</div>
      <Heading>{title}</Heading>
      <p>{desc}</p>
    </div>
  );
}
function Preview({ name, title }: { name: string; title: string }) {
  const [large, set] = useState(false);
  const img = (
    <img
      src={"/previews/" + name + ".webp"}
      alt={title + " in the demonstration environment"}
      loading="lazy"
    />
  );
  return (
    <>
      <button
        className="preview plain"
        aria-label={"Enlarge " + title + " screenshot"}
        onClick={() => set(true)}
      >
        {img}
      </button>
      {large && (
        <Dialog title={title + " · Demo capture"} close={() => set(false)}>
          {img}
        </Dialog>
      )}
    </>
  );
}
function PlatformFeatureExplorer({ home = false }) {
  const [params, set] = useSearchParams(),
    f = features.find((v) => v.id === params.get("feature")) || features[0];
  return (
    <section className="wrap inner">
      <Intro
        home={home}
        label="Platform"
        title="A complete SOC in one platform."
        desc="Integrated security capabilities that work together from detection to response."
      />
      <div className="explorer">
        <div className="selector" role="group" aria-label="Capabilities">
          {features.map((v) => (
            <button
              key={v.id}
              aria-pressed={f === v}
              onClick={() =>
                set(
                  { feature: v.id },
                  { replace: true, preventScrollReset: true },
                )
              }
            >
              <v.icon />
              {v.label}
            </button>
          ))}
        </div>
        <article key={f.id}>
          <h2>{f.title || f.label}</h2>
          <p>{f.body}</p>
          <ul>
            {f.points.map((v) => (
              <li key={v}>
                <Check />
                {v}
              </li>
            ))}
          </ul>
          <Link to={"/documentation?feature=" + f.id}>
            View documentation <ArrowRight />
          </Link>
          <Preview name={f.image} title={f.label} />
        </article>
      </div>
    </section>
  );
}
function TeamMemberCard({ member: m }: { member: (typeof people)[number] }) {
  return (
    <article className="person">
      <div className="monogram" aria-hidden="true">
        {m.initials}
      </div>
      <div>
        <h2>{m.name}</h2>
        <p>Co-Founder &amp; {m.role}</p>
        <div className="tags">
          {m.tags.map((t) => (
            <span key={t}>{t}</span>
          ))}
        </div>
        <a
          aria-label={"Contact " + m.name + " by email"}
          title={m.email}
          href={"mailto:" + m.email}
        >
          <Mail /> Contact
        </a>
      </div>
    </article>
  );
}
function Team({ home = false }) {
  return (
    <section className="wrap inner">
      <Intro
        home={home}
        label="The Team"
        title="Built by engineers. Designed for defenders."
        desc="A team of four cybersecurity and engineering enthusiasts building an intelligent SOC platform as an academic project."
      />
      <div className="people">
        {people.map((m) => (
          <TeamMemberCard key={m.name} member={m} />
        ))}
      </div>
    </section>
  );
}
function ArchitectureDiagram({ home = false }) {
  const [detail, set] = useState<string[]>();
  return (
    <section className="wrap inner">
      <Intro
        home={home}
        label="Architecture"
        title="From telemetry to response."
        desc="A modular architecture that processes security telemetry, detects threats and enables end-to-end incident response."
      />
      <div className="flow">
        {flow.map((g, i) => (
          <article key={g.name} className={i === 1 ? "core" : ""}>
            <h2>{g.name}</h2>
            {g.nodes.map(([Icon, name, text], j) => (
              <div key={name}>
                {j > 0 && i === 1 && <ArrowDown />}
                <button onClick={() => set([name, text])}>
                  <Icon />
                  {name}
                </button>
              </div>
            ))}
          </article>
        ))}
      </div>
      {detail && (
        <Dialog title={detail[0]} close={() => set(undefined)}>
          <p>{detail[1]}</p>
          <Link to="/documentation">
            Read documentation <ArrowRight />
          </Link>
        </Dialog>
      )}
    </section>
  );
}
function Research({ home = false }) {
  return (
    <section className="wrap inner">
      <Intro
        home={home}
        label="Research"
        title="Evaluating the detection pipeline."
        desc="A controlled experiment measured how HEIMDALL handled synthetic telemetry on a single development machine."
      />
      <div className="story">
        <div>
          <h3>Detection checks</h3>
          <p>
            Each of 14 rules received a positive group and a negative control.
            All 28 groups behaved as expected. These checks use labeled inputs
            and cannot establish real-world accuracy.
          </p>
        </div>
        <div>
          <h3>Ingestion benchmark</h3>
          <p>
            SQLite stored 100,000 benign observations in 100.015 seconds,
            including one rate-limit wait. The in-process client averaged 999.85
            events per second.
          </p>
        </div>
      </div>
      {home ? (
        <Link to="/research">
          Review methodology <ArrowRight />
        </Link>
      ) : (
        <div className="prose">
          <h2>Reproduce the study</h2>
          <p>
            From the backend directory with the locked dependencies installed,
            run <code>python evaluate_soc.py</code>. The script uses a
            disposable database. Compare throughput, memory and latency using
            the same batches of 500 observations.
          </p>
          <p>
            The baseline used Windows, Python 3.12.6 and an AMD Ryzen 7 5800H.
            The 95th percentile of 14 positive requests was 29.80 ms. This
            measures the request through alert creation. Network and broker
            delays were outside the experiment.
          </p>
          <p>
            The project repository includes the full protocol in{" "}
            <code>docs/EVALUATION.md</code>.
          </p>
          <GitHub />
        </div>
      )}
    </section>
  );
}
function Documentation({ home = false }) {
  const [params, set] = useSearchParams(),
    active =
      features.find((v) => v.id === params.get("feature")) || features[0];
  return (
    <section className="wrap inner">
      <Intro
        home={home}
        label="Documentation"
        title="Analyst resources."
        desc="Start with the isolated lab or follow a specific investigation workflow."
      />
      <div className="docLinks">
        <Link to="/demo-guide">
          Demo guide <ArrowRight />
        </Link>
        <Link to="/architecture">
          System architecture <ArrowRight />
        </Link>
        <Link to="/research">
          Evaluation <ArrowRight />
        </Link>
        <GitHub />
      </div>
      {home ? (
        <Link to="/documentation">
          Browse documentation <ArrowRight />
        </Link>
      ) : (
        <div className="prose">
          <label>
            Workflow{" "}
            <select
              value={active.id}
              onChange={(e) => set({ feature: e.target.value })}
            >
              {features.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.label}
                </option>
              ))}
            </select>
          </label>
          <h2>{active.label}</h2>
          <p>{active.note}</p>
          <Link to={"/platform?feature=" + active.id}>
            Open feature preview <ArrowRight />
          </Link>
          <h2>API and access</h2>
          <p>
            Explore the full application walkthrough without signing in. Request
            operational access from the sign-in page. Administrators approve
            requests and issue single-use invitations through Settings. Console
            sessions use bearer authentication. Each telemetry source has a
            separate key. Keep keys out of URLs and screenshots.
          </p>
          <p>
            The versioned API starts at <code>/api/v1</code>. Refer to{" "}
            <code>docs/API_REFERENCE.md</code> and{" "}
            <code>docs/openapi.json</code> in the project checkout for endpoint
            contracts and request examples.
          </p>
        </div>
      )}
    </section>
  );
}
function DemoGuide() {
  const env = useData("/environment");
  return (
    <section className="wrap inner">
      <Intro
        label="Application Walkthrough & Lab"
        title="Follow an alert through resolution."
        desc="Explore the interactive application walkthrough with full component details, or launch the separate local Demo Lab for offline classroom replays."
      />
      <div className="prose">
        <DemoLink />
        {env.data?.demo ? (
          <Link className="cta primary" to="/demo-lab">
            Access Demo Lab <ArrowRight />
          </Link>
        ) : (
          <>
            <h2>Start the isolated lab</h2>
            <p>
              Use a separate checkout with the backend dependencies and frontend
              build installed as described in the README. From the repository
              root on Windows run
            </p>
            <pre>.\backend\.venv\Scripts\python.exe .\backend\demo.py</pre>
            <p>
              Choose a local administrator password. Open the lab at{" "}
              <code>http://127.0.0.1:8080/demo-lab</code> and sign in.
            </p>
            <GitHub />
          </>
        )}
        <h2>Scenario A</h2>
        <p>
          Replay the authentication records. Inspect the five failed sign-ins,
          open the resulting alert and create an incident. Review the evidence,
          request a simulated response and document the resolution before
          downloading the PDF.
        </p>
        <Preview name="lab" title="Demo Lab" />
      </div>
    </section>
  );
}
function Home() {
  return (
    <>
      <EarthHero />
      <CapabilityStrip />
      <section className="wrap inner story">
        <Intro
          home
          label="The project"
          title="One investigation, from event to report."
          desc="HEIMDALL is an academic project that connects telemetry, rule decisions and analyst actions through a shared evidence record."
        />
        <Preview name="overview" title="Operations Overview" />
      </section>
      <PlatformFeatureExplorer home />
      <ArchitectureDiagram home />
      <section className="wrap inner story">
        <Preview name="alert" title="Alert investigation" />
        <div>
          <div className="eyebrow">Security operations workflow</div>
          <h2>Trace the evidence.</h2>
          <ol>
            <li>Inspect the event and the rule that matched.</li>
            <li>Check related observations and indicator sources.</li>
            <li>Open an incident and record the analyst’s findings.</li>
            <li>Review a simulated response and export the case.</li>
          </ol>
        </div>
      </section>
      <Research home />
      <Team home />
      <Documentation home />
      <section className="wrap inner faq">
        <h2>Frequently asked questions</h2>
        {[
          [
            "Does the walkthrough use fake or mock data?",
            "No. The application walkthrough documents real backend workflows, rules, and components without synthetic alert lists. Inside the signed-in console, all views read live database records.",
          ],
          [
            "Can a playbook change an endpoint?",
            "No. The current response workflow records approved simulations only.",
          ],
          [
            "Does the lab require an AI provider?",
            "No. The review uses recorded evidence and predefined recommendations. Local ranking is optional.",
          ],
        ].map(([q, a]) => (
          <details key={q}>
            <summary>{q}</summary>
            <p>{a}</p>
          </details>
        ))}
      </section>
      <section className="wrap inner finalCta">
        <h2>Explore the application walkthrough.</h2>
        <DemoLink />
      </section>
    </>
  );
}
const screens: Record<string, React.ComponentType> = {
  "/": Home,
  "/platform": PlatformFeatureExplorer,
  "/architecture": ArchitectureDiagram,
  "/team": Team,
  "/research": Research,
  "/documentation": Documentation,
  "/demo-guide": DemoGuide,
};
export default function Public() {
  const { pathname } = useLocation(),
    Page = screens[pathname];
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return (
    <div className="publicSite" key={pathname}>
      <PublicHeader home={pathname === "/"} />
      <main>
        <Page />
      </main>
      <PublicFooter />
    </div>
  );
}
