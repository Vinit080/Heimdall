import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Shield,
  Radio,
  ArrowRight,
  ChevronRight,
  Layers,
  Clock,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { openCookiePreferences } from '@/components/common/CookieConsentBanner';

export default function DataUsagePage() {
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
                  DECLARATION
                </span>
              </div>
              <p className="text-[9px] font-mono tracking-widest text-muted-foreground uppercase leading-none">
                DATA USAGE &amp; TELEMETRY // v2.4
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
            <span className="text-foreground dark:text-slate-200 font-semibold">TELEMETRY GOVERNANCE: AUDITED</span>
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
            <Layers className="w-3.5 h-3.5 text-foreground" />
            <span>TELEMETRY ISOLATION &amp; RETENTION SPECIFICATION</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold font-code uppercase tracking-tight text-foreground">
            Data Usage &amp; Telemetry Declaration
          </h1>
          <p className="mt-2 text-xs sm:text-sm text-muted-foreground font-mono">
            ARCHITECTURAL COMMITMENT // METADATA-FIRST ZERO-PAYLOAD INSPECTION
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Quick Index */}
          <aside className="md:col-span-1 hidden md:block">
            <div className="sticky top-20 p-4 rounded-sm bg-card border border-border/80 space-y-2 font-mono text-xs">
              <span className="text-[10px] text-muted-foreground uppercase tracking-widest block mb-2 font-bold">
                SECTIONS
              </span>
              <a href="#philosophy" className="block text-muted-foreground hover:text-foreground transition-colors">
                1. Core Philosophy
              </a>
              <a href="#what-we-collect" className="block text-muted-foreground hover:text-foreground transition-colors">
                2. What We Ingest
              </a>
              <a href="#what-we-never" className="block text-muted-foreground hover:text-foreground transition-colors">
                3. What We Never Ingest
              </a>
              <a href="#retention" className="block text-muted-foreground hover:text-foreground transition-colors">
                4. Retention Schedules
              </a>
              <a href="#threat-sharing" className="block text-muted-foreground hover:text-foreground transition-colors">
                5. Threat Intel Anonymization
              </a>
              <a href="#purge" className="block text-muted-foreground hover:text-foreground transition-colors">
                6. Tenant Purge Protocol
              </a>
            </div>
          </aside>

          {/* Core Declaration */}
          <div className="md:col-span-3 space-y-8 font-sans text-xs sm:text-sm leading-relaxed text-muted-foreground">
            {/* Section 1 */}
            <section id="philosophy" className="p-6 rounded-sm bg-card border border-border/80 space-y-3">
              <h2 className="text-base font-bold font-code uppercase tracking-wider text-foreground flex items-center gap-2">
                <ChevronRight className="w-4 h-4 text-foreground" />
                1. Architectural Philosophy: Metadata Defense
              </h2>
              <p>
                Heimdall is engineered on a fundamental security principle: <strong className="text-foreground">effective cyber defense does not require reading customer business payloads</strong>. By focusing strictly on execution behavior, memory allocation ancestry, and network protocol handshakes, Heimdall stops zero-day threats without ever opening document contents, database records, or user emails.
              </p>
            </section>

            {/* Section 2 */}
            <section id="what-we-collect" className="p-6 rounded-sm bg-card border border-border/80 space-y-3">
              <h2 className="text-base font-bold font-code uppercase tracking-wider text-foreground flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                2. What Heimdall Sensors Specifically Ingest
              </h2>
              <p>
                When our EDR sensors and edge honeypots are deployed across your infrastructure, telemetry ingestion is strictly restricted to:
              </p>

              <div className="space-y-2 font-mono text-xs">
                <div className="p-3 rounded-sm bg-secondary/30 border border-border/80 flex items-start gap-2.5">
                  <span className="text-emerald-400">✓</span>
                  <div>
                    <span className="font-bold text-foreground">Process Execution Ancestry:</span> Process ID (PID), parent PID, executable path, command-line arguments, and SHA-256 binary hash.
                  </div>
                </div>

                <div className="p-3 rounded-sm bg-secondary/30 border border-border/80 flex items-start gap-2.5">
                  <span className="text-emerald-400">✓</span>
                  <div>
                    <span className="font-bold text-foreground">Network Socket Metadata:</span> Source IP, destination IP, port number, protocol (TCP/UDP), and bytes transferred.
                  </div>
                </div>

                <div className="p-3 rounded-sm bg-secondary/30 border border-border/80 flex items-start gap-2.5">
                  <span className="text-emerald-400">✓</span>
                  <div>
                    <span className="font-bold text-foreground">Honeypot Decoy Traps:</span> Synthetic canary token access attempts (e.g. dummy AWS keys probed by adversary scanners).
                  </div>
                </div>

                <div className="p-3 rounded-sm bg-secondary/30 border border-border/80 flex items-start gap-2.5">
                  <span className="text-emerald-400">✓</span>
                  <div>
                    <span className="font-bold text-foreground">Host Telemetry:</span> Machine hostname, operating system release, active sensor agent version, and CPU/RAM overhead statistics.
                  </div>
                </div>
              </div>
            </section>

            {/* Section 3 */}
            <section id="what-we-never" className="p-6 rounded-sm bg-card border border-border/80 space-y-3">
              <h2 className="text-base font-bold font-code uppercase tracking-wider text-foreground flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-400" />
                3. What Heimdall NEVER Collects or Inspects
              </h2>
              <p>
                To maintain uncompromising privacy boundaries, Heimdall explicitly refuses to collect:
              </p>
              <ul className="list-disc pl-5 space-y-1.5 text-xs font-mono text-foreground">
                <li>End-user keystrokes or audio/video inputs.</li>
                <li>Contents of corporate documents, spreadsheets, or source code files.</li>
                <li>Unencrypted end-user passwords or credentials.</li>
                <li>Customer database records or personal consumer information.</li>
                <li>Decrypted TLS payload bodies.</li>
              </ul>
            </section>

            {/* Section 4 */}
            <section id="retention" className="p-6 rounded-sm bg-card border border-border/80 space-y-4">
              <h2 className="text-base font-bold font-code uppercase tracking-wider text-foreground flex items-center gap-2">
                <Clock className="w-4 h-4 text-foreground" />
                4. Telemetry Retention Schedule
              </h2>
              <p>
                Data is purged on a strict automated rolling schedule to prevent unnecessary data accumulation:
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 font-mono text-xs">
                <div className="p-3.5 rounded-sm bg-secondary/30 border border-border/80">
                  <span className="text-[10px] uppercase text-muted-foreground block">Raw Event Telemetry</span>
                  <span className="text-lg font-bold text-foreground mt-1 block">30 DAYS</span>
                  <p className="text-[10px] text-muted-foreground mt-1 font-sans">
                    Detailed socket connections and sensor heartbeats.
                  </p>
                </div>

                <div className="p-3.5 rounded-sm bg-secondary/30 border border-border/80">
                  <span className="text-[10px] uppercase text-muted-foreground block">SOC Case Records</span>
                  <span className="text-lg font-bold text-foreground mt-1 block">365 DAYS</span>
                  <p className="text-[10px] text-muted-foreground mt-1 font-sans">
                    Incident tickets, containment logs, and analyst notes.
                  </p>
                </div>

                <div className="p-3.5 rounded-sm bg-secondary/30 border border-border/80">
                  <span className="text-[10px] uppercase text-muted-foreground block">Neutralized IOC Signatures</span>
                  <span className="text-lg font-bold text-emerald-400 mt-1 block">PERMANENT</span>
                  <p className="text-[10px] text-muted-foreground mt-1 font-sans">
                    De-identified adversary hashes used for collective defense.
                  </p>
                </div>
              </div>
            </section>

            {/* Section 5 */}
            <section id="threat-sharing" className="p-6 rounded-sm bg-card border border-border/80 space-y-3">
              <h2 className="text-base font-bold font-code uppercase tracking-wider text-foreground flex items-center gap-2">
                <ChevronRight className="w-4 h-4 text-foreground" />
                5. Anonymized Threat Intelligence Sharing
              </h2>
              <p>
                When an attacker probes a Heimdall edge honeypot or launches a known malicious tool against a sensor node, the attacker&rsquo;s observable indicators (e.g., C2 IP address, weaponized dropper hash) are added to our global threat reputation index. All customer identifiers, hostnames, and internal subnets are completely stripped before observable indicators enter our global intelligence feed.
              </p>
            </section>

            {/* Section 6 */}
            <section id="purge" className="p-6 rounded-sm bg-card border border-border/80 space-y-3">
              <h2 className="text-base font-bold font-code uppercase tracking-wider text-foreground flex items-center gap-2">
                <ChevronRight className="w-4 h-4 text-foreground" />
                6. Tenant Purge &amp; Deregistration Protocol
              </h2>
              <p>
                Upon decommissioning an enterprise tenant or upon written request to <span className="text-foreground">support@heimdall.bond</span>, our operations team will execute a hard database purge of all historical sensor event tables, canary credentials, and case journals within 72 hours.
              </p>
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
            <Link to="/data-usage" className="text-foreground underline uppercase">Data Usage</Link>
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
