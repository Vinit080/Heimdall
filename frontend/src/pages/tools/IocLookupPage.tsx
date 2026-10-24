import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Shield,
  Search,
  Terminal,
  Activity,
  Copy,
  Download,
  ExternalLink,
  RefreshCw,
  ArrowRight,
  Radio
} from 'lucide-react';
import api from '@/services/api';

interface IocReport {
  query: string;
  type: string;
  verdict: string;
  threat_score: number;
  threat_family: string;
  category: string;
  mitre_tactics: string[];
  country: string;
  asn: string;
  action_recommendation: string;
  correlated_events_count: number;
  last_updated: string;
}

const PRELOADED_SAMPLES = [
  { label: 'Cobalt Strike C2 (IP)', value: '194.26.29.112' },
  { label: 'Mirai SSH Scanner (IP)', value: '45.142.122.9' },
  { label: 'Log4j Exploit Probe (IP)', value: '89.248.165.73' },
  { label: 'Qakbot Payload (Hash)', value: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855' },
];

export default function IocLookupPage() {
  const [query, setQuery] = useState('194.26.29.112');
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState<IocReport | null>(null);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Live Chrono Clock (matches MainLayout exactly)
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

  // Fetch real telemetry for initial sample on mount
  useEffect(() => {
    handleSearch('194.26.29.112');
  }, []);

  const handleSearch = async (targetQuery?: string) => {
    const q = (targetQuery || query).trim();
    if (!q) return;

    setLoading(true);
    setSearchError(null);
    try {
      const res = await api.get(`/intel/lookup?q=${encodeURIComponent(q)}`);
      setReport(res.data);
    } catch {
      setSearchError(`Unable to query threat reputation for '${q}'. Please ensure the indicator format is valid and backend service is reachable.`);
      setReport(null);
    } finally {
      setLoading(false);
    }
  };

  const copyAsJson = () => {
    if (!report) return;
    navigator.clipboard.writeText(JSON.stringify(report, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const exportStixJson = () => {
    if (!report) return;
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `heimdall-ioc-${report.query.replace(/[^a-zA-Z0-9]/g, '_')}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-grid-hairline bg-background text-foreground dark selection:bg-white selection:text-black font-sans antialiased flex flex-col">
      {/* Top Aerospace Command Bar (Matches MainLayout exactly) */}
      <header className="h-13 bg-white/85 dark:bg-[#070b12]/85 backdrop-blur-xl border-b border-border/80 flex items-center justify-between px-4 shrink-0 z-50 sticky top-0">
        <div className="flex items-center gap-4">
          <Link to="/" className="flex items-center gap-2.5">
            {/* Geometric High-Tech Shield Emblem */}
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
                  IOC INTEL
                </span>
              </div>
              <p className="text-[9px] font-mono tracking-widest text-muted-foreground uppercase leading-none">
                THREAT INTELLIGENCE &amp; MITRE LOOKUP
              </p>
            </div>
          </Link>
        </div>

        {/* Center Live Telemetry Status */}
        <div className="hidden lg:flex items-center gap-6 font-mono text-[11px] text-muted-foreground tracking-wider">
          <div className="flex items-center gap-2 bg-secondary/50 px-2.5 py-1 rounded-sm border border-border/60">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
            </span>
            <span className="text-foreground dark:text-slate-200 font-semibold">GLOBAL INTEL ONLINE</span>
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

        {/* Right Action Cluster */}
        <div className="flex items-center gap-2.5">
          <Link
            to="/demo"
            className="hidden sm:flex items-center gap-1.5 h-8 px-3 text-xs font-mono font-medium tracking-wider uppercase border border-border/80 hover:bg-secondary/70 text-foreground transition-all rounded-sm"
          >
            <span>LIVE DEMO</span>
          </Link>

          <a
            href="https://support.heimdall.bond"
            className="hidden md:flex items-center gap-1.5 h-8 px-3 text-xs font-mono font-medium tracking-wider uppercase border border-border/80 hover:bg-secondary/70 text-foreground transition-all rounded-sm"
          >
            <span>HELPDESK</span>
            <ExternalLink className="w-3 h-3 text-muted-foreground" />
          </a>

          <Link
            to="/login"
            className="h-8 px-3.5 text-xs font-mono font-semibold tracking-wider uppercase bg-white text-black hover:bg-slate-200 rounded-sm shadow-sm transition-all flex items-center gap-1.5"
          >
            <span>SIGN IN</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </header>

      {/* Main Tool Container */}
      <main className="relative z-10 flex-1 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 w-full">
        {/* Header Hero */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 bg-secondary/60 px-3 py-1 rounded-sm border border-border/80 text-[11px] font-mono text-muted-foreground uppercase tracking-widest mb-4">
            <Activity className="w-3.5 h-3.5 text-foreground animate-pulse" />
            <span>PUBLIC SEC-OPS TELEMETRY SEARCH</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-bold font-code uppercase tracking-tight text-foreground">
            Global IOC &amp; Threat Reputation Analyzer
          </h1>
          <p className="mt-3 text-muted-foreground max-w-2xl mx-auto text-xs sm:text-sm font-sans leading-relaxed">
            Check any IP address, domain, or executable file hash against Heimdall&apos;s real-time threat intelligence and MITRE ATT&amp;CK correlation engine.
          </p>
        </div>

        {/* Search Bar */}
        <div className="p-6 rounded-sm bg-card border border-border/80 shadow-sm">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSearch();
            }}
            className="flex flex-col sm:flex-row gap-2.5"
          >
            <div className="relative flex-1">
              <Terminal className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Paste IP address, FQDN domain, or MD5/SHA-256 hash..."
                className="w-full pl-10 pr-4 py-2.5 rounded-sm bg-secondary/30 border border-border/80 focus:border-foreground text-foreground placeholder:text-muted-foreground text-xs font-mono outline-none transition-all"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="h-10 px-6 rounded-sm bg-white text-black hover:bg-slate-200 font-mono text-xs font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-2 shadow-sm disabled:opacity-50 shrink-0"
            >
              {loading ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Scanning...</span>
                </>
              ) : (
                <>
                  <Search className="w-3.5 h-3.5" />
                  <span>Analyze Threat</span>
                </>
              )}
            </button>
          </form>

          {/* Preset Buttons */}
          <div className="flex flex-wrap items-center gap-2 mt-4 text-xs font-mono text-muted-foreground">
            <span className="text-[11px] uppercase tracking-wider">Known Samples:</span>
            {PRELOADED_SAMPLES.map((sample) => (
              <button
                key={sample.value}
                type="button"
                onClick={() => {
                  setQuery(sample.value);
                  handleSearch(sample.value);
                }}
                className="px-2.5 py-1 rounded-sm bg-secondary/40 hover:bg-secondary text-foreground border border-border/80 text-[11px] transition-colors"
              >
                {sample.label}
              </button>
            ))}
          </div>
        </div>

        {/* Error Alert */}
        {searchError && (
          <div className="mt-6 p-4 rounded-sm bg-rose-500/10 border border-rose-500/30 text-rose-400 font-mono text-xs flex items-center justify-between">
            <span>{searchError}</span>
            <button
              onClick={() => handleSearch()}
              className="px-2.5 py-1 rounded-sm bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 font-bold uppercase tracking-wider"
            >
              Retry
            </button>
          </div>
        )}

        {/* Loading State */}
        {loading && !report && (
          <div className="mt-6 p-12 text-center rounded-sm bg-card border border-border/80">
            <RefreshCw className="w-8 h-8 animate-spin text-muted-foreground mx-auto mb-3" />
            <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
              Interrogating threat intelligence telemetry nodes...
            </p>
          </div>
        )}

        {/* Report Card */}
        {report && (
          <div className="mt-6 rounded-sm bg-card border border-border/80 shadow-sm overflow-hidden">
            {/* Report Header */}
            <div className="p-5 border-b border-border/80 bg-secondary/20 flex flex-wrap items-center justify-between gap-4">
              <div>
                <span className="text-[10px] font-mono text-muted-foreground uppercase tracking-widest block">
                  ANALYZED OBSERVABLE ({report.type})
                </span>
                <span className="text-lg font-bold font-mono text-foreground break-all">{report.query}</span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={copyAsJson}
                  className="h-8 px-3 rounded-sm bg-secondary hover:bg-secondary/80 text-foreground text-xs font-mono uppercase tracking-wider flex items-center gap-1.5 border border-border/80 transition-colors"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>{copied ? 'Copied' : 'Copy'}</span>
                </button>
                <button
                  type="button"
                  onClick={exportStixJson}
                  className="h-8 px-3 rounded-sm bg-secondary hover:bg-secondary/80 text-foreground text-xs font-mono uppercase tracking-wider flex items-center gap-1.5 border border-border/80 transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export JSON</span>
                </button>
              </div>
            </div>

            {/* Metrics Dashboard */}
            <div className="p-5 sm:p-6 space-y-4">
              {/* Top Row Severity & Verdict */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-4 rounded-sm bg-secondary/30 border border-border/80 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-mono text-muted-foreground uppercase tracking-widest">Threat Score</span>
                    <div className="text-2xl font-bold font-mono mt-1 text-rose-400">
                      {report.threat_score} <span className="text-xs text-muted-foreground">/ 100</span>
                    </div>
                  </div>
                  <div className="w-10 h-10 rounded-sm border border-rose-500/40 bg-rose-950/30 flex items-center justify-center font-mono font-bold text-xs text-rose-300">
                    {report.threat_score}%
                  </div>
                </div>

                <div className="p-4 rounded-sm bg-secondary/30 border border-border/80 sm:col-span-2 flex flex-col justify-between">
                  <span className="text-[10px] font-mono text-muted-foreground uppercase tracking-widest">Verdict Classification</span>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                    <span className="text-base font-bold font-mono text-foreground uppercase">{report.verdict}</span>
                  </div>
                  <div className="text-xs font-mono text-muted-foreground mt-1">
                    Category: <span className="text-foreground font-semibold">{report.category}</span> | Family: <span className="text-foreground">{report.threat_family}</span>
                  </div>
                </div>
              </div>

              {/* Geo & Network Details */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 font-mono text-xs">
                <div className="p-3.5 rounded-sm bg-secondary/30 border border-border/80">
                  <span className="text-muted-foreground block text-[10px] uppercase tracking-widest">Country / Jurisdiction</span>
                  <span className="text-foreground font-semibold mt-1 block">{report.country}</span>
                </div>
                <div className="p-3.5 rounded-sm bg-secondary/30 border border-border/80">
                  <span className="text-muted-foreground block text-[10px] uppercase tracking-widest">Autonomous System (ASN)</span>
                  <span className="text-foreground font-semibold mt-1 block truncate">{report.asn}</span>
                </div>
                <div className="p-3.5 rounded-sm bg-secondary/30 border border-border/80">
                  <span className="text-muted-foreground block text-[10px] uppercase tracking-widest">Correlated Incidents</span>
                  <span className="text-foreground font-semibold mt-1 block">{report.correlated_events_count} matching signals</span>
                </div>
              </div>

              {/* MITRE ATT&CK Mapping */}
              <div className="p-4 rounded-sm bg-secondary/30 border border-border/80">
                <span className="text-[10px] font-mono text-muted-foreground uppercase tracking-widest block mb-2.5">
                  Correlated MITRE ATT&amp;CK Tactics &amp; Techniques
                </span>
                {report.mitre_tactics && report.mitre_tactics.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {report.mitre_tactics.map((tactic, idx) => (
                      <span
                        key={idx}
                        className="px-2.5 py-1 rounded-sm bg-secondary text-foreground border border-border/80 font-mono text-xs"
                      >
                        {tactic}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs font-mono text-muted-foreground">No active MITRE tactics mapped to this clean indicator.</p>
                )}
              </div>

              {/* Autonomous Remediation Playbook Recommendation */}
              <div className="p-4 rounded-sm bg-secondary/40 border border-border/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                  <span className="text-[10px] font-mono uppercase tracking-widest block font-bold text-muted-foreground">
                    RECOMMENDED DEFENSE CONTAINMENT
                  </span>
                  <p className="text-xs font-mono font-semibold text-foreground mt-1">{report.action_recommendation}</p>
                </div>
                <Link
                  to="/login"
                  className="h-8 px-4 rounded-sm bg-white text-black hover:bg-slate-200 font-mono font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 transition-all shadow-sm shrink-0"
                >
                  <span>Execute in SOC</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* Bottom Banner */}
        <div className="mt-8 p-6 rounded-sm bg-card border border-border/80 text-center">
          <h3 className="text-base font-bold font-code uppercase text-foreground">Need continuous enterprise threat monitoring?</h3>
          <p className="text-xs text-muted-foreground mt-1 max-w-xl mx-auto font-sans">
            Deploy Heimdall sensor agents across your Linux and Windows fleet for automatic zero-day detection and sub-second isolation.
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/demo"
              className="h-8 px-4 rounded-sm bg-secondary hover:bg-secondary/80 text-foreground font-mono font-medium text-xs uppercase tracking-wider border border-border/80 transition-colors flex items-center justify-center"
            >
              Explore Live Demo Mode
            </Link>
            <a
              href="https://support.heimdall.bond"
              target="_blank"
              rel="noreferrer"
              className="h-8 px-4 rounded-sm bg-secondary hover:bg-secondary/80 text-foreground font-mono font-medium text-xs uppercase tracking-wider border border-border/80 transition-colors flex items-center gap-1.5 justify-center"
            >
              <span>Security Helpdesk</span>
              <ExternalLink className="w-3.5 h-3.5 text-muted-foreground" />
            </a>
          </div>
        </div>
      </main>
    </div>
  );
}
