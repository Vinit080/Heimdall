import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Shield,
  FileCheck2,
  Radio,
  ArrowRight,
  ChevronRight,
  Scale,
  Zap,
  Lock,
  AlertTriangle,
  UserCheck,
  CheckCircle2
} from 'lucide-react';
import { openCookiePreferences } from '@/components/common/CookieConsentBanner';

export default function UserAgreementPage() {
  const [utcTime, setUtcTime] = useState('');

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setUtcTime(now.toUTCString().slice(17, 25) + ' UTC');
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-screen bg-grid-hairline bg-background text-foreground dark selection:bg-white selection:text-black font-sans antialiased flex flex-col">
      {/* Top Aerospace Command Bar */}
      <header className="h-13 bg-white/85 dark:bg-[#070b12]/85 backdrop-blur-xl border-b border-border/80 flex items-center justify-between px-4 shrink-0 z-50 sticky top-0">
        <div className="flex items-center gap-4">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="relative w-7 h-7 flex items-center justify-center bg-slate-900 dark:bg-white text-white dark:text-black rounded-sm shadow-sm">
              <Shield className="w-4 h-4 fill-current" />
              <div className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 bg-emerald-500 rounded-full" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-sm tracking-wider font-code text-foreground dark:text-white">
                  HEIMDALL
                </span>
                <span className="text-[10px] font-mono px-1.5 py-0.2 bg-secondary text-muted-foreground rounded-sm border border-border/80">
                  LEGAL
                </span>
              </div>
              <p className="text-[9px] font-mono tracking-widest text-muted-foreground uppercase leading-none">
                END-USER AGREEMENT // EULA v2.4
              </p>
            </div>
          </Link>
        </div>

        {/* Center Live Telemetry */}
        <div className="hidden lg:flex items-center gap-6 font-mono text-[11px] text-muted-foreground tracking-wider">
          <div className="flex items-center gap-2 bg-secondary/50 px-2.5 py-1 rounded-sm border border-border/60">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
            </span>
            <span className="text-foreground dark:text-slate-200 font-semibold">LEGAL CLEARANCE: ACTIVE</span>
          </div>

          <div className="flex items-center gap-1.5">
            <Radio className="w-3.5 h-3.5 text-amber-500" />
            <span className="text-amber-600 dark:text-amber-400 font-semibold">DEFCON 2 // ACTIVE</span>
          </div>

          <div className="flex items-center gap-1.5 font-mono text-muted-foreground">
            <span>CHRONO:</span>
            <span className="text-foreground dark:text-slate-200 font-bold">{utcTime || '00:00:00 UTC'}</span>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            to="/register"
            className="h-8 px-3.5 text-xs font-mono font-semibold tracking-wider uppercase bg-white text-black hover:bg-slate-200 rounded-sm shadow-sm transition-all flex items-center gap-1.5"
          >
            <span>REGISTER NODE</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 w-full space-y-10">
        {/* Header Hero */}
        <div>
          <div className="inline-flex items-center gap-2 bg-secondary/60 px-3 py-1 rounded-sm border border-border/80 text-[11px] font-mono text-muted-foreground uppercase tracking-widest mb-4">
            <FileCheck2 className="w-3.5 h-3.5 text-emerald-400" />
            <span>OPERATOR MASTER TERMS &amp; CONDITIONS OF ACCESS</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold font-code uppercase tracking-tight text-foreground">
            End-User Operator Agreement
          </h1>
          <p className="mt-2 text-xs sm:text-sm text-muted-foreground font-mono">
            MANDATORY ACCEPTANCE UPON ENROLLMENT // VERSION 2.4-ENTERPRISE
          </p>
        </div>

        {/* Layout: Sidebar + Sections */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Quick Jump Sidebar */}
          <aside className="lg:col-span-1 space-y-2 text-xs font-mono">
            <div className="p-3 bg-secondary/40 rounded-sm border border-border/80 space-y-2 sticky top-20">
              <span className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider block">
                Agreement Clauses
              </span>
              <nav className="flex flex-col space-y-1.5 text-muted-foreground">
                <a href="#license-grant" className="hover:text-foreground transition-colors flex items-center gap-1">
                  <ChevronRight className="w-3 h-3" /> 1. License Grant
                </a>
                <a href="#operator-conduct" className="hover:text-foreground transition-colors flex items-center gap-1">
                  <ChevronRight className="w-3 h-3" /> 2. Operator Conduct
                </a>
                <a href="#autonomous-response" className="hover:text-foreground transition-colors flex items-center gap-1">
                  <ChevronRight className="w-3 h-3" /> 3. Autonomous Actions
                </a>
                <a href="#telemetry-consent" className="hover:text-foreground transition-colors flex items-center gap-1">
                  <ChevronRight className="w-3 h-3" /> 4. Telemetry Consent
                </a>
                <a href="#intellectual-property" className="hover:text-foreground transition-colors flex items-center gap-1">
                  <ChevronRight className="w-3 h-3" /> 5. IP &amp; IOC Rights
                </a>
                <a href="#credential-termination" className="hover:text-foreground transition-colors flex items-center gap-1">
                  <ChevronRight className="w-3 h-3" /> 6. Revocation
                </a>
              </nav>

              <div className="pt-3 border-t border-border/80 space-y-1.5 text-[11px]">
                <div className="text-muted-foreground">Governing Policy:</div>
                <Link to="/terms" className="text-foreground hover:underline block">Master Terms &rarr;</Link>
                <Link to="/privacy" className="text-foreground hover:underline block">Privacy Policy &rarr;</Link>
                <Link to="/data-usage" className="text-foreground hover:underline block">Data Usage &rarr;</Link>
              </div>
            </div>
          </aside>

          {/* Policy Clauses */}
          <div className="lg:col-span-3 space-y-8 text-sm leading-relaxed text-muted-foreground">
            {/* Clause 1 */}
            <section id="license-grant" className="p-6 rounded-sm bg-card border border-border/80 space-y-3">
              <h2 className="text-base font-bold font-code uppercase tracking-wider text-foreground flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-emerald-400" />
                1. Grant of Operator Clearance &amp; Limited License
              </h2>
              <p>
                By enrolling as an operator or deploying Heimdall sensor binaries, you are granted a non-exclusive, non-transferable, revocable license to access the Heimdall SOC console, trigger threat hunting queries, and monitor designated corporate endpoint assets.
              </p>
              <p>
                This license is strictly conditioned upon verified compliance with our <Link to="/terms" className="text-foreground underline">Master Terms of Service</Link> and is granted solely for authorized defensive cybersecurity monitoring.
              </p>
            </section>

            {/* Clause 2 */}
            <section id="operator-conduct" className="p-6 rounded-sm bg-card border border-border/80 space-y-4">
              <h2 className="text-base font-bold font-code uppercase tracking-wider text-foreground flex items-center gap-2">
                <Scale className="w-4 h-4 text-foreground" />
                2. Acceptable Operator Conduct &amp; Prohibitions
              </h2>
              <p>
                Operators must not misuse platform credentials, intelligence feeds, or sensor endpoints. Specifically, you covenant that you will not:
              </p>
              <ul className="space-y-2 list-disc list-inside text-xs font-mono text-foreground bg-secondary/30 p-4 rounded-sm border border-border/80">
                <li>Deploy Heimdall telemetry sensors onto computers, servers, or networks without verified written authorization from the asset owner.</li>
                <li>Utilize sandbox or honeytoken infrastructure to generate, weaponize, or propagate live malware campaigns.</li>
                <li>Attempt to bypass rate limits, reverse-engineer proprietary correlation engines, or extract multi-tenant threat feeds.</li>
                <li>Share administrator accounts or API keys across unauthorized third parties.</li>
              </ul>
            </section>

            {/* Clause 3 */}
            <section id="autonomous-response" className="p-6 rounded-sm bg-card border border-border/80 space-y-4">
              <h2 className="text-base font-bold font-code uppercase tracking-wider text-foreground flex items-center gap-2">
                <Zap className="w-4 h-4 text-amber-500" />
                3. Authorization for Autonomous Remediation &amp; Isolation
              </h2>
              <div className="p-3.5 rounded-sm bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-400 text-xs font-mono flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  CRITICAL OPERATIONAL NOTICE: Heimdall incorporates autonomous containment mechanisms. Enrolling an asset grants explicit authorization for automated defensive actions.
                </span>
              </div>
              <p>
                You explicitly authorize Heimdall to execute rapid containment playbooks upon detection of high-confidence adversarial behavior, including:
              </p>
              <ul className="space-y-1.5 list-disc list-inside text-xs font-mono">
                <li>Automated firewall packet blackholing of detected C2 beacons.</li>
                <li>Host process termination for unauthorized DLL injections or credential dumping.</li>
                <li>Immediate network segment isolation to prevent lateral movement.</li>
              </ul>
              <p className="text-xs">
                You acknowledge that automated containment is designed to protect overall network integrity and agree that Heimdall is not liable for secondary workflow disruptions resulting from authorized threat neutralization.
              </p>
            </section>

            {/* Clause 4 */}
            <section id="telemetry-consent" className="p-6 rounded-sm bg-card border border-border/80 space-y-3">
              <h2 className="text-base font-bold font-code uppercase tracking-wider text-foreground flex items-center gap-2">
                <Lock className="w-4 h-4 text-foreground" />
                4. Telemetry Processing &amp; Confidentiality
              </h2>
              <p>
                Heimdall processes sensor telemetry in strict accordance with our <Link to="/data-usage" className="text-foreground underline">Data Usage Declaration</Link> and <Link to="/privacy" className="text-foreground underline">Privacy Policy</Link>. All transmitted socket descriptors, process hashes, and canary triggers are encrypted in transit via TLS 1.3 cryptographic tunnels.
              </p>
              <p>
                We do not inspect decrypted TLS payload contents or extract sensitive personal data from customer workloads.
              </p>
            </section>

            {/* Clause 5 */}
            <section id="intellectual-property" className="p-6 rounded-sm bg-card border border-border/80 space-y-3">
              <h2 className="text-base font-bold font-code uppercase tracking-wider text-foreground flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                5. Intellectual Property &amp; Threat Intelligence Collective
              </h2>
              <p>
                Customer retains sole ownership of customer proprietary data and confidential network logs. Heimdall retains exclusive ownership of the Heimdall platform, machine learning correlation models, sensor firmware, and anonymized global threat indicators.
              </p>
              <p>
                Anonymized attacker hashes and adversary IP observables discovered by edge honeypots enter our collective defense index to protect all participating enterprise nodes.
              </p>
            </section>

            {/* Clause 6 */}
            <section id="credential-termination" className="p-6 rounded-sm bg-card border border-border/80 space-y-3">
              <h2 className="text-base font-bold font-code uppercase tracking-wider text-foreground flex items-center gap-2">
                <ChevronRight className="w-4 h-4 text-foreground" />
                6. Revocation of Clearance &amp; Decommissioning
              </h2>
              <p>
                Heimdall reserves the right to immediately terminate credentials or quarantine tenant API keys if unauthorized scanning, abusive traffic, or violations of acceptable operator conduct are detected.
              </p>
              <div className="pt-2 text-xs font-mono text-muted-foreground">
                Inquiries concerning authorized clearance or licensing may be dispatched to <span className="text-foreground">support@heimdall.bond</span>.
              </div>
            </section>
          </div>
        </div>
      </main>

      {/* Standardized Legal Footer */}
      <footer className="border-t border-border/80 bg-card/60 py-8 text-xs font-mono text-muted-foreground mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Shield className="w-3.5 h-3.5 text-foreground" />
            <span className="text-foreground uppercase tracking-wider font-bold">HEIMDALL DEFENSE PLATFORM</span>
            <span>// LEGAL &amp; GOVERNANCE</span>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-[11px]">
            <Link to="/agreement" className="text-foreground underline uppercase">User Agreement</Link>
            <span>•</span>
            <Link to="/terms" className="hover:text-foreground transition-colors uppercase">Terms of Service</Link>
            <span>•</span>
            <Link to="/privacy" className="hover:text-foreground transition-colors uppercase">Privacy Policy</Link>
            <span>•</span>
            <Link to="/data-usage" className="hover:text-foreground transition-colors uppercase">Data Usage</Link>
            <span>•</span>
            <Link to="/security" className="hover:text-foreground transition-colors uppercase">Security &amp; Sub-processors</Link>
            <span>•</span>
            <button type="button" onClick={openCookiePreferences} className="hover:text-foreground transition-colors uppercase cursor-pointer">
              Cookie Preferences
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
