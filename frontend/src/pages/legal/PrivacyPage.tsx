import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Shield,
  Lock,
  Radio,
  ArrowRight,
  ChevronRight,
  Database,
  KeyRound
} from 'lucide-react';
import { openCookiePreferences } from '@/components/common/CookieConsentBanner';

export default function PrivacyPage() {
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
                  PRIVACY
                </span>
              </div>
              <p className="text-[9px] font-mono tracking-widest text-muted-foreground uppercase leading-none">
                DATA PRIVACY &amp; GDPR // v2.4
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
            <span className="text-foreground dark:text-slate-200 font-semibold">PRIVACY REGISTRY: ACTIVE</span>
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
            to="/login"
            className="h-8 px-3.5 text-xs font-mono font-semibold tracking-wider uppercase bg-white text-black hover:bg-slate-200 rounded-sm shadow-sm transition-all flex items-center gap-1.5"
          >
            <span>CONSOLE</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 w-full space-y-10">
        <div>
          <div className="inline-flex items-center gap-2 bg-secondary/60 px-3 py-1 rounded-sm border border-border/80 text-[11px] font-mono text-muted-foreground uppercase tracking-widest mb-4">
            <Lock className="w-3.5 h-3.5 text-foreground" />
            <span>GDPR, CCPA &amp; ENTERPRISE PRIVACY STATEMENT</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold font-code uppercase tracking-tight text-foreground">
            Enterprise Privacy Policy
          </h1>
          <p className="mt-2 text-xs sm:text-sm text-muted-foreground font-mono">
            LAST REVISED: OCTOBER 2026 // COMPLIANT WITH EU REGULATION 2016/679 (GDPR)
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Quick Index */}
          <aside className="md:col-span-1 hidden md:block">
            <div className="sticky top-20 p-4 rounded-sm bg-card border border-border/80 space-y-2 font-mono text-xs">
              <span className="text-[10px] text-muted-foreground uppercase tracking-widest block mb-2 font-bold">
                SECTIONS
              </span>
              <a href="#overview" className="block text-muted-foreground hover:text-foreground transition-colors">
                1. Roles &amp; Scope
              </a>
              <a href="#collection" className="block text-muted-foreground hover:text-foreground transition-colors">
                2. Information Collected
              </a>
              <a href="#usage" className="block text-muted-foreground hover:text-foreground transition-colors">
                3. Purpose of Processing
              </a>
              <a href="#security" className="block text-muted-foreground hover:text-foreground transition-colors">
                4. Data Encryption
              </a>
              <a href="#rights" className="block text-muted-foreground hover:text-foreground transition-colors">
                5. Data Subject Rights
              </a>
              <a href="#contact" className="block text-muted-foreground hover:text-foreground transition-colors">
                6. Contact &amp; DPO
              </a>
            </div>
          </aside>

          {/* Legal Content */}
          <div className="md:col-span-3 space-y-8 font-sans text-xs sm:text-sm leading-relaxed text-muted-foreground">
            {/* Section 1 */}
            <section id="overview" className="p-6 rounded-sm bg-card border border-border/80 space-y-3">
              <h2 className="text-base font-bold font-code uppercase tracking-wider text-foreground flex items-center gap-2">
                <ChevronRight className="w-4 h-4 text-foreground" />
                1. Roles &amp; Regulatory Scope
              </h2>
              <p>
                This Privacy Policy describes how Heimdall (&ldquo;we&rdquo;, &ldquo;us&rdquo;) processes personal information and endpoint telemetry when you interact with our websites, APIs, and security agent software. Under GDPR Article 28 and applicable privacy frameworks:
              </p>
              <ul className="list-disc pl-5 space-y-1.5 text-xs font-mono text-foreground">
                <li>
                  <strong className="text-white">Customer as Data Controller:</strong> You control the deployment of EDR sensors and own the telemetry streams emitted from your endpoints.
                </li>
                <li>
                  <strong className="text-white">Heimdall as Data Processor:</strong> We process telemetry solely pursuant to your documented instructions to detect threats, isolate attackers, and maintain platform security.
                </li>
              </ul>
            </section>

            {/* Section 2 */}
            <section id="collection" className="p-6 rounded-sm bg-card border border-border/80 space-y-3">
              <h2 className="text-base font-bold font-code uppercase tracking-wider text-foreground flex items-center gap-2">
                <ChevronRight className="w-4 h-4 text-foreground" />
                2. Categories of Information Processed
              </h2>
              <p>We classify information into two strictly delineated categories:</p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div className="p-4 rounded-sm bg-secondary/30 border border-border/80 space-y-2">
                  <div className="flex items-center gap-2 font-mono text-xs font-bold text-foreground uppercase">
                    <KeyRound className="w-3.5 h-3.5 text-foreground" />
                    <span>Account &amp; Admin Data</span>
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    Analyst full name, enterprise email address, hashed passwords (bcrypt), multi-factor authentication secrets (TOTP), and role-based access permissions.
                  </p>
                </div>

                <div className="p-4 rounded-sm bg-secondary/30 border border-border/80 space-y-2">
                  <div className="flex items-center gap-2 font-mono text-xs font-bold text-foreground uppercase">
                    <Database className="w-3.5 h-3.5 text-foreground" />
                    <span>Endpoint Telemetry</span>
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    Hostnames, IPv4/IPv6 addresses, OS kernel versions, SHA-256 process executable hashes, network socket connections, and honeypot interaction records.
                  </p>
                </div>
              </div>

              <p className="text-xs italic pt-2">
                Heimdall does not collect, index, or store unencrypted user passwords, end-user biometric data, or corporate financial documents.
              </p>
            </section>

            {/* Section 3 */}
            <section id="usage" className="p-6 rounded-sm bg-card border border-border/80 space-y-3">
              <h2 className="text-base font-bold font-code uppercase tracking-wider text-foreground flex items-center gap-2">
                <ChevronRight className="w-4 h-4 text-foreground" />
                3. Purpose of Processing &amp; Legal Basis
              </h2>
              <p>We process data under the following lawful bases:</p>
              <ul className="list-disc pl-5 space-y-2 text-xs">
                <li>
                  <strong className="text-foreground">Contractual Performance (GDPR Art. 6.1.b):</strong> Authenticating authorized SOC analysts, dispatching EDR host isolation commands, and triaging support incident tickets.
                </li>
                <li>
                  <strong className="text-foreground">Legitimate Interest (GDPR Art. 6.1.f):</strong> Correlating IOC hashes against global threat actors, training honeypot decoy models, and defending infrastructure from DDoS.
                </li>
              </ul>
            </section>

            {/* Section 4 */}
            <section id="security" className="p-6 rounded-sm bg-card border border-border/80 space-y-3">
              <h2 className="text-base font-bold font-code uppercase tracking-wider text-foreground flex items-center gap-2">
                <ChevronRight className="w-4 h-4 text-foreground" />
                4. Data Encryption &amp; Infrastructure Safeguards
              </h2>
              <p>
                All endpoint telemetry emitted by Heimdall EDR sensors is encrypted in transit using TLS 1.3 / WSS cryptographic tunnels. At rest, data is stored in partitioned PostgreSQL databases with AES-256 transparent encryption hosted by our verified infrastructure partners.
              </p>
              <p>
                Detailed disclosures regarding third-party hosting partners are codified in our <Link to="/security" className="text-foreground underline">Sub-processors Transparency Directory</Link>.
              </p>
            </section>

            {/* Section 5 */}
            <section id="rights" className="p-6 rounded-sm bg-card border border-border/80 space-y-3">
              <h2 className="text-base font-bold font-code uppercase tracking-wider text-foreground flex items-center gap-2">
                <ChevronRight className="w-4 h-4 text-foreground" />
                5. Your Data Subject Rights (GDPR &amp; CCPA)
              </h2>
              <p>
                Depending on your jurisdiction, you have the right to request access to your personal information, request rectification of inaccurate records, or exercise the Right to Erasure (&ldquo;Right to be Forgotten&rdquo;).
              </p>
              <p>
                To request an export of your account logs or execute a full tenant telemetry purge, dispatch a request to our compliance queue.
              </p>
            </section>

            {/* Section 6 */}
            <section id="contact" className="p-6 rounded-sm bg-card border border-border/80 space-y-3">
              <h2 className="text-base font-bold font-code uppercase tracking-wider text-foreground flex items-center gap-2">
                <ChevronRight className="w-4 h-4 text-foreground" />
                6. Privacy Inquiries &amp; Data Protection Officer
              </h2>
              <p>
                For questions regarding this policy or to exercise your statutory rights under GDPR/CCPA, contact our privacy response team:
              </p>
              <div className="p-3 rounded-sm bg-secondary/30 border border-border/80 font-mono text-xs text-foreground space-y-1">
                <div>HEIMDALL DEFENSE PLATFORM // DATA PRIVACY OFFICE</div>
                <div>Contact: <span className="text-emerald-400">support@heimdall.bond</span></div>
                <div>Direct SLA: Requests addressed within 30 calendar days</div>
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
            <Link to="/agreement" className="hover:text-foreground transition-colors uppercase">User Agreement</Link>
            <span>•</span>
            <Link to="/terms" className="hover:text-foreground transition-colors uppercase">Terms of Service</Link>
            <span>•</span>
            <Link to="/privacy" className="text-foreground underline uppercase">Privacy Policy</Link>
            <span>•</span>
            <Link to="/data-usage" className="hover:text-foreground transition-colors uppercase">Data Usage</Link>
            <span>•</span>
            <Link to="/security" className="hover:text-foreground transition-colors uppercase">Security &amp; Sub-processors</Link>
            <span>•</span>
            <button type="button" onClick={openCookiePreferences} className="hover:text-foreground transition-colors uppercase">
              Cookie Preferences
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
