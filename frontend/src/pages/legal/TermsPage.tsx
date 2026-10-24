import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Shield,
  AlertTriangle,
  Radio,
  ArrowRight,
  ChevronRight,
  Scale
} from 'lucide-react';
import { openCookiePreferences } from '@/components/common/CookieConsentBanner';

export default function TermsPage() {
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
                TERMS &amp; CONDITIONS // v2.4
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
            <span className="text-foreground dark:text-slate-200 font-semibold">LEGAL REGISTRY: CURRENT</span>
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
            <Scale className="w-3.5 h-3.5 text-foreground" />
            <span>ENTERPRISE MASTER SERVICES AGREEMENT</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold font-code uppercase tracking-tight text-foreground">
            Terms &amp; Conditions of Service
          </h1>
          <p className="mt-2 text-xs sm:text-sm text-muted-foreground font-mono">
            EFFECTIVE DATE: OCTOBER 2026 // VERSION 2.4-ENTERPRISE
          </p>
        </div>

        {/* Content Layout */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Quick Index */}
          <aside className="md:col-span-1 hidden md:block">
            <div className="sticky top-20 p-4 rounded-sm bg-card border border-border/80 space-y-2 font-mono text-xs">
              <span className="text-[10px] text-muted-foreground uppercase tracking-widest block mb-2 font-bold">
                SECTIONS
              </span>
              <a href="#acceptance" className="block text-muted-foreground hover:text-foreground transition-colors">
                1. Acceptance of Terms
              </a>
              <a href="#authorized-use" className="block text-muted-foreground hover:text-foreground transition-colors">
                2. Authorized Use
              </a>
              <a href="#edr-sensors" className="block text-muted-foreground hover:text-foreground transition-colors">
                3. EDR &amp; Honeypot Fleet
              </a>
              <a href="#containment" className="block text-muted-foreground hover:text-foreground transition-colors">
                4. Automated Containment
              </a>
              <a href="#liability" className="block text-muted-foreground hover:text-foreground transition-colors">
                5. Limitation of Liability
              </a>
              <a href="#termination" className="block text-muted-foreground hover:text-foreground transition-colors">
                6. Service Termination
              </a>
            </div>
          </aside>

          {/* Legal Clauses */}
          <div className="md:col-span-3 space-y-8 font-sans text-xs sm:text-sm leading-relaxed text-muted-foreground">
            {/* Clause 1 */}
            <section id="acceptance" className="p-6 rounded-sm bg-card border border-border/80 space-y-3">
              <h2 className="text-base font-bold font-code uppercase tracking-wider text-foreground flex items-center gap-2">
                <ChevronRight className="w-4 h-4 text-foreground" />
                1. Acceptance of Terms
              </h2>
              <p>
                By accessing, downloading sensor binaries, or connecting systems to the Heimdall Autonomous Cyber Defense Platform (&ldquo;Heimdall&rdquo;, &ldquo;we&rdquo;, &ldquo;us&rdquo;), you (&ldquo;Customer&rdquo;, &ldquo;User&rdquo;) agree to be legally bound by these Terms and Conditions. If you are entering into this agreement on behalf of a corporation, organization, or government entity, you represent and warrant that you possess the full authority to bind that entity.
              </p>
            </section>

            {/* Clause 2 */}
            <section id="authorized-use" className="p-6 rounded-sm bg-card border border-border/80 space-y-3">
              <h2 className="text-base font-bold font-code uppercase tracking-wider text-foreground flex items-center gap-2">
                <ChevronRight className="w-4 h-4 text-foreground" />
                2. Authorized Use &amp; Defense Exclusivity
              </h2>
              <p>
                Heimdall provides enterprise cyber defense, honeypot telemetry, MITRE ATT&amp;CK correlation, and automated incident containment capabilities. You agree to use the platform and its agent sensors solely for lawful cybersecurity defense, security operations, and threat hunting across network infrastructure and host endpoints that you own or are expressly authorized in writing to monitor.
              </p>
              <div className="p-3 rounded-sm bg-rose-950/40 border border-rose-500/40 text-rose-300 font-mono text-xs flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
                <span>
                  Prohibited Action: You shall not use Heimdall sensors, canary tokens, or API integrations to perform unauthorized intrusion, surveillance, or adversary operations against third-party systems.
                </span>
              </div>
            </section>

            {/* Clause 3 */}
            <section id="edr-sensors" className="p-6 rounded-sm bg-card border border-border/80 space-y-3">
              <h2 className="text-base font-bold font-code uppercase tracking-wider text-foreground flex items-center gap-2">
                <ChevronRight className="w-4 h-4 text-foreground" />
                3. EDR Sensor Fleet &amp; Canary Token Deployment
              </h2>
              <p>
                The Heimdall EDR sensor binary (Windows / Linux) operates with kernel and system-level privileges to intercept zero-day malware, process injection (T1055), and credential dumping (T1003). You acknowledge that deploying sensor software on mission-critical servers carries operational responsibilities, and you must review sensor compatibility with your host OS environments.
              </p>
              <p>
                Canary tokens and honeypots deploy decoy credentials, AWS API keys, and synthetic databases designed to entice and trap adversaries. You agree not to store actual customer PII or production cryptographic keys inside synthetic canary token parameters.
              </p>
            </section>

            {/* Clause 4 */}
            <section id="containment" className="p-6 rounded-sm bg-card border border-border/80 space-y-3">
              <h2 className="text-base font-bold font-code uppercase tracking-wider text-foreground flex items-center gap-2">
                <ChevronRight className="w-4 h-4 text-foreground" />
                4. Automated Host Isolation &amp; Kill-Switch Actions
              </h2>
              <p>
                Heimdall provides autonomous response capabilities, including automated host firewall blackholing, process termination, and credential revocation upon detection of high-confidence threats. You maintain full administrative authority to configure rule thresholds and override automated containment actions via the SOC Console.
              </p>
            </section>

            {/* Clause 5 */}
            <section id="liability" className="p-6 rounded-sm bg-card border border-border/80 space-y-3">
              <h2 className="text-base font-bold font-code uppercase tracking-wider text-foreground flex items-center gap-2">
                <ChevronRight className="w-4 h-4 text-foreground" />
                5. Limitation of Liability &amp; Disclaimers
              </h2>
              <p>
                TO THE MAXIMUM EXTENT PERMITTED BY APPLICABLE LAW, HEIMDALL IS PROVIDED ON AN &ldquo;AS IS&rdquo; AND &ldquo;AS AVAILABLE&rdquo; BASIS WITHOUT WARRANTIES OF ANY KIND, EXPRESS OR IMPLIED. HEIMDALL DOES NOT WARRANT THAT THE SERVICE WILL PREVENT 100% OF ADVANCED CYBER ATTACKS OR INTRUSIONS. UNDER NO CIRCUMSTANCES SHALL HEIMDALL BE LIABLE FOR INDIRECT, INCIDENTAL, PUNITIVE, OR CONSEQUENTIAL DAMAGES, INCLUDING LOSS OF DATA OR NETWORK DOWNTIME RESULTING FROM AUTOMATED QUARANTINE ACTIONS.
              </p>
            </section>

            {/* Clause 6 */}
            <section id="termination" className="p-6 rounded-sm bg-card border border-border/80 space-y-3">
              <h2 className="text-base font-bold font-code uppercase tracking-wider text-foreground flex items-center gap-2">
                <ChevronRight className="w-4 h-4 text-foreground" />
                6. Service Termination &amp; Sensor Deregistration
              </h2>
              <p>
                Either party may terminate the service subscription at any time. Upon termination, Customer must deregister sensor agents and remove honeypot configurations. Heimdall will purge endpoint telemetry pursuant to our <Link to="/data-usage" className="text-foreground underline">Data Usage Declaration</Link>.
              </p>
              <div className="pt-2 text-xs font-mono text-muted-foreground">
                Inquiries concerning legal contracts may be submitted directly to our compliance registry at <span className="text-foreground">support@heimdall.bond</span>.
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
            <Link to="/terms" className="text-foreground underline uppercase">Terms of Service</Link>
            <span>•</span>
            <Link to="/privacy" className="hover:text-foreground transition-colors uppercase">Privacy Policy</Link>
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
