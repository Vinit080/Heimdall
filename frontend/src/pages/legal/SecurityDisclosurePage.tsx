import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Shield,
  ShieldCheck,
  Radio,
  ArrowRight,
  ExternalLink,
  ChevronRight,
  Lock,
  Server,
  KeyRound,
  FileCode,
  CheckCircle2,
  Clock
} from 'lucide-react';
import { openCookiePreferences } from '@/components/common/CookieConsentBanner';

export default function SecurityDisclosurePage() {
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
                  SECURITY
                </span>
              </div>
              <p className="text-[9px] font-mono tracking-widest text-muted-foreground uppercase leading-none">
                DISCLOSURE &amp; SUB-PROCESSORS // RFC 9116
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
            <span className="text-foreground dark:text-slate-200 font-semibold">SECURITY CLEARANCE: PUBLIC</span>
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
        {/* Header Hero */}
        <div>
          <div className="inline-flex items-center gap-2 bg-secondary/60 px-3 py-1 rounded-sm border border-border/80 text-[11px] font-mono text-muted-foreground uppercase tracking-widest mb-4">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>RESPONSIBLE DISCLOSURE &amp; CLOUD INFRASTRUCTURE</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold font-code uppercase tracking-tight text-foreground">
            Vulnerability Disclosure &amp; Sub-processors
          </h1>
          <p className="mt-2 text-xs sm:text-sm text-muted-foreground font-mono">
            RFC 9116 COMPLIANT // UPDATED OCTOBER 2026 // SAFE HARBOR DIRECTIVE
          </p>
        </div>

        {/* Layout: Sidebar + Sections */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Quick Jump Sidebar */}
          <aside className="lg:col-span-1 space-y-2 text-xs font-mono">
            <div className="p-3 bg-secondary/40 rounded-sm border border-border/80 space-y-2 sticky top-20">
              <span className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider block">
                Index Navigation
              </span>
              <nav className="flex flex-col space-y-1.5 text-muted-foreground">
                <a href="#safe-harbor" className="hover:text-foreground transition-colors flex items-center gap-1">
                  <ChevronRight className="w-3 h-3" /> Safe Harbor
                </a>
                <a href="#scope" className="hover:text-foreground transition-colors flex items-center gap-1">
                  <ChevronRight className="w-3 h-3" /> Scope &amp; Rules
                </a>
                <a href="#sla" className="hover:text-foreground transition-colors flex items-center gap-1">
                  <ChevronRight className="w-3 h-3" /> Reporting &amp; SLA
                </a>
                <a href="#security-txt" className="hover:text-foreground transition-colors flex items-center gap-1">
                  <ChevronRight className="w-3 h-3" /> security.txt
                </a>
                <a href="#sub-processors" className="hover:text-foreground transition-colors flex items-center gap-1">
                  <ChevronRight className="w-3 h-3" /> Sub-processors
                </a>
                <a href="#controls" className="hover:text-foreground transition-colors flex items-center gap-1">
                  <ChevronRight className="w-3 h-3" /> System Controls
                </a>
              </nav>

              <div className="pt-3 border-t border-border/80">
                <a
                  href="/.well-known/security.txt"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-[11px] text-foreground hover:underline"
                >
                  <FileCode className="w-3 h-3" />
                  <span>RFC 9116 security.txt</span>
                  <ExternalLink className="w-2.5 h-2.5" />
                </a>
              </div>
            </div>
          </aside>

          {/* Policy Clauses */}
          <div className="lg:col-span-3 space-y-8 text-sm leading-relaxed text-muted-foreground">
            {/* Safe Harbor */}
            <section id="safe-harbor" className="p-6 rounded-sm bg-card border border-border/80 space-y-3">
              <h2 className="text-base font-bold font-code uppercase tracking-wider text-foreground flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                1. Safe Harbor Commitment
              </h2>
              <p>
                Heimdall considers security research conducted in good faith to be an essential safeguard for the internet ecosystem. We explicitly commit not to initiate civil actions or pursue criminal complaints against security researchers who investigate, test, and report vulnerabilities in accordance with this policy.
              </p>
              <p>
                If an inquiry or legal action is initiated by a third party against you for research conducted strictly within the bounds of this safe harbor, we will take reasonable steps to make known that your activities were conducted in compliance with our program.
              </p>
            </section>

            {/* Scope */}
            <section id="scope" className="p-6 rounded-sm bg-card border border-border/80 space-y-4">
              <h2 className="text-base font-bold font-code uppercase tracking-wider text-foreground flex items-center gap-2">
                <Shield className="w-4 h-4 text-foreground" />
                2. Scope &amp; Rules of Engagement
              </h2>
              <p>
                Security testing is welcome on all publicly accessible web domains and API gateways owned by Heimdall:
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 font-mono text-xs">
                <div className="p-3 rounded-sm bg-secondary/30 border border-emerald-500/30">
                  <span className="text-[10px] text-emerald-400 uppercase font-bold block mb-1">In Scope</span>
                  <ul className="space-y-1 text-muted-foreground list-disc list-inside">
                    <li><code className="text-foreground">heimdall.bond</code> &amp; subdomains</li>
                    <li><code className="text-foreground">api.heimdall.bond</code> &amp; REST routes</li>
                    <li>Public telemetry collector ingestion</li>
                    <li>Authentication &amp; Session controls</li>
                  </ul>
                </div>

                <div className="p-3 rounded-sm bg-secondary/30 border border-rose-500/30">
                  <span className="text-[10px] text-rose-400 uppercase font-bold block mb-1">Out of Scope</span>
                  <ul className="space-y-1 text-muted-foreground list-disc list-inside">
                    <li>Volumetric Denial of Service (DoS/DDoS)</li>
                    <li>Physical security or social engineering</li>
                    <li>Automated scrapers impacting availability</li>
                    <li>Accessing or exfiltrating other tenants&apos; data</li>
                  </ul>
                </div>
              </div>
            </section>

            {/* SLA & Reporting */}
            <section id="sla" className="p-6 rounded-sm bg-card border border-border/80 space-y-4">
              <h2 className="text-base font-bold font-code uppercase tracking-wider text-foreground flex items-center gap-2">
                <Clock className="w-4 h-4 text-foreground" />
                3. Vulnerability Reporting Protocol &amp; SLA
              </h2>
              <p>
                To report a vulnerability, please dispatch an encrypted email with detailed reproduction steps, proof-of-concept payloads, and risk impact analysis to:
              </p>

              <div className="p-3.5 rounded-sm bg-secondary/40 border border-border/80 font-mono text-xs space-y-1 text-foreground">
                <div className="flex items-center gap-2">
                  <KeyRound className="w-3.5 h-3.5 text-foreground" />
                  <span className="font-bold">Primary Security Ingestion:</span>
                  <span className="text-emerald-400">support@heimdall.bond</span>
                </div>
                <div className="text-[11px] text-muted-foreground">
                  Subject Prefix: <code className="text-foreground">[VULN-DISCLOSURE] - &lt;Title&gt;</code>
                </div>
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 mt-1.5 shrink-0" />
                  <span><strong>Initial Acknowledgement:</strong> Within 48 business hours of receipt.</span>
                </div>
                <div className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 mt-1.5 shrink-0" />
                  <span><strong>Triage &amp; Severity Scoring:</strong> Within 5 business days using CVSS v3.1 framework.</span>
                </div>
                <div className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 mt-1.5 shrink-0" />
                  <span><strong>Remediation &amp; Disclosure:</strong> We will keep you updated weekly until a patch is deployed. We request coordinated disclosure allowing 90 days before public publishing.</span>
                </div>
              </div>
            </section>

            {/* RFC 9116 security.txt */}
            <section id="security-txt" className="p-6 rounded-sm bg-card border border-border/80 space-y-3">
              <h2 className="text-base font-bold font-code uppercase tracking-wider text-foreground flex items-center gap-2">
                <FileCode className="w-4 h-4 text-foreground" />
                4. RFC 9116 Machine-Readable Security Endpoint
              </h2>
              <p>
                In compliance with RFC 9116 standards, our platform hosts a canonical security declaration file at the standard location:
              </p>
              <div className="p-3 bg-secondary/30 rounded-sm border border-border/80 font-mono text-xs text-foreground">
                <code>https://www.heimdall.bond/.well-known/security.txt</code>
              </div>
              <p className="text-xs">
                Automated security scanners, security researchers, and bot operators can parse this file to find authorized points of contact and safe harbor guidelines.
              </p>
            </section>

            {/* Sub-processors Directory */}
            <section id="sub-processors" className="p-6 rounded-sm bg-card border border-border/80 space-y-4">
              <h2 className="text-base font-bold font-code uppercase tracking-wider text-foreground flex items-center gap-2">
                <Server className="w-4 h-4 text-foreground" />
                5. Authorized Cloud Sub-processors
              </h2>
              <p>
                Heimdall engages verified third-party cloud infrastructure providers to deliver high availability, low-latency edge caching, and scalable threat analysis. All sub-processors are bound by Data Processing Addendums (DPAs) incorporating EU Standard Contractual Clauses:
              </p>

              <div className="border border-border/80 rounded-sm overflow-x-auto">
                <table className="w-full text-left text-xs font-mono">
                  <thead className="bg-secondary/60 text-foreground border-b border-border/80 text-[10px] uppercase">
                    <tr>
                      <th className="p-3">Vendor / Entity</th>
                      <th className="p-3">Infrastructure Role</th>
                      <th className="p-3">Hosting Jurisdiction</th>
                      <th className="p-3">Compliance Safeguards</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60 text-muted-foreground">
                    <tr>
                      <td className="p-3 font-semibold text-foreground">Vercel Inc.</td>
                      <td className="p-3">Frontend edge deployment, CDN asset distribution, TLS termination</td>
                      <td className="p-3">United States / Global Edge</td>
                      <td className="p-3 text-[11px]">SOC 2 Type II, ISO 27001</td>
                    </tr>
                    <tr>
                      <td className="p-3 font-semibold text-foreground">Render Services Inc.</td>
                      <td className="p-3">Backend API compute runtime, async threat scoring engine</td>
                      <td className="p-3">United States (Oregon / Virginia)</td>
                      <td className="p-3 text-[11px]">SOC 2 Type II, Encrypted VPC</td>
                    </tr>
                    <tr>
                      <td className="p-3 font-semibold text-foreground">Supabase Inc. / AWS</td>
                      <td className="p-3">Managed PostgreSQL database, telemetry storage, automated backups</td>
                      <td className="p-3">United States (AWS us-east-1)</td>
                      <td className="p-3 text-[11px]">SOC 2 Type II, AES-256 Rest Encryption</td>
                    </tr>
                    <tr>
                      <td className="p-3 font-semibold text-foreground">Cloudflare, Inc.</td>
                      <td className="p-3">Authoritative DNS resolution, Web Application Firewall (WAF), DDoS filtering</td>
                      <td className="p-3">United States / Global Anycast</td>
                      <td className="p-3 text-[11px]">SOC 2 Type II, PCI DSS Level 1</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>

            {/* System Controls */}
            <section id="controls" className="p-6 rounded-sm bg-card border border-border/80 space-y-3">
              <h2 className="text-base font-bold font-code uppercase tracking-wider text-foreground flex items-center gap-2">
                <Lock className="w-4 h-4 text-foreground" />
                6. Platform Controls &amp; Vulnerability Management
              </h2>
              <p>
                Heimdall incorporates automated dependency analysis, secret vulnerability scanning in continuous integration pipelines, and strict static application security testing (SAST) prior to all production code releases.
              </p>
              <div className="pt-2 text-xs font-mono text-muted-foreground">
                For questions regarding vendor risk management or compliance certifications, reach out to <span className="text-foreground">support@heimdall.bond</span>.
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
            <Link to="/privacy" className="hover:text-foreground transition-colors uppercase">Privacy Policy</Link>
            <span>•</span>
            <Link to="/data-usage" className="hover:text-foreground transition-colors uppercase">Data Usage</Link>
            <span>•</span>
            <Link to="/security" className="text-foreground underline uppercase">Security &amp; Sub-processors</Link>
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
