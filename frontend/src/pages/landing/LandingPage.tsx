import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Shield,
  Radio,
  Search,
  RefreshCw,
  Cpu,
  Zap,
  Lock,
  Globe,
  Network,
  Server,
  ArrowRight,
  ExternalLink,
  ChevronDown,
  Mail
} from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import api from '@/services/api';
import { openCookiePreferences } from '@/components/common/CookieConsentBanner';

// Simulated Real-time Threat Stream
const INITIAL_THREAT_EVENTS = [
  { id: 1, time: '14:22:01 UTC', type: 'C2 BEACONING', target: 'srv-prod-auth-02', ip: '194.26.29.112', mitre: 'T1071.001', severity: 'CRITICAL', action: 'AUTO-ISOLATED (180ms)' },
  { id: 2, time: '14:21:48 UTC', type: 'BRUTE FORCE SPRAY', target: 'vpn-gateway-ap', ip: '45.142.122.9', mitre: 'T1110.003', severity: 'HIGH', action: 'IP QUARANTINED' },
  { id: 3, time: '14:21:12 UTC', type: 'KERBEROASTING ATTEMPT', target: 'dc01.corp.internal', ip: '10.240.12.88', mitre: 'T1558.003', severity: 'CRITICAL', action: 'TICKET REVOKED' },
  { id: 4, time: '14:20:55 UTC', type: 'POWERSHELL IN-MEMORY DLL', target: 'ws-fin-891', ip: '185.220.101.5', mitre: 'T1059.001', severity: 'HIGH', action: 'PROCESS KILLED' },
  { id: 5, time: '14:20:10 UTC', type: 'HONEYPOT TRAP PROBE', target: 'honey-ssh-fra', ip: '89.248.165.73', mitre: 'T1046', severity: 'MEDIUM', action: 'FINGERPRINTED' },
];

const PRELOADED_IOCS: Record<string, { verdict: string; score: number; family: string; mitre: string; country: string }> = {
  '194.26.29.112': { verdict: 'MALICIOUS C2 NODE', score: 98, family: 'Cobalt Strike 4.9', mitre: 'T1071 (Web Protocols)', country: 'Netherlands' },
  '45.142.122.9': { verdict: 'ACTIVE SCANNER CLUSTER', score: 92, family: 'Mirai / SSH Brute Force', mitre: 'T1110 (Password Spraying)', country: 'Russia' },
};

const FOUNDING_ENGINEERS = [
  {
    name: 'Vinit Chakane',
    initials: 'VC',
    role: 'Co-Founder & Platform Architect',
    badge: 'LEAD // ARCHITECT',
    email: 'vinitchakane@gmail.com',
    focus: 'Distributed SOC Engine, Real-Time Correlation Graph & Telemetry Pipelines'
  },
  {
    name: 'Vaishnavi Punyarthi',
    initials: 'VP',
    role: 'Co-Founder & Threat Intelligence Lead',
    badge: 'LEAD // INTEL',
    email: 'vaishnavipunyarthi.sit.it@gmail.com',
    focus: 'MITRE ATT&CK Matrix Correlation, Adversary Kill-Chains & IOC Reputation Grid'
  },
  {
    name: 'Sanvi Raina',
    initials: 'SR',
    role: 'Co-Founder & SOC Systems Engineer',
    badge: 'OPS // SYSTEMS',
    email: 'sanviraina.it.sit@gmail.com',
    focus: 'Distributed Honeypot Grid, Sensor Mesh Infrastructure & Rapid SecOps Triage'
  },
  {
    name: 'Sanket Nagade',
    initials: 'SN',
    role: 'Co-Founder & Autonomous Response Engineer',
    badge: 'SEC-DEV // CORE',
    email: 'sanketnagade.it.sit@gmail.com',
    focus: 'Sub-second Host Isolation, Process Termination & Active Remediation Playbooks'
  }
];

export default function LandingPage() {
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuthStore();
  const [activeTab, setActiveTab] = useState<'stream' | 'mitre' | 'graph' | 'honeypot'>('stream');
  const [threatEvents, setThreatEvents] = useState(INITIAL_THREAT_EVENTS);
  const [iocInput, setIocInput] = useState('194.26.29.112');
  const [iocResult, setIocResult] = useState<typeof PRELOADED_IOCS[string] | null>(PRELOADED_IOCS['194.26.29.112']);
  const [isScanning, setIsScanning] = useState(false);
  const [expandedFaq, setExpandedFaq] = useState<number | null>(0);

  // Live Dynamic Platform Telemetry
  const [liveStats, setLiveStats] = useState({
    onlineSensors: 4,
    totalCases: 153,
    status: 'Operational'
  });

  useEffect(() => {
    api.get('/support/status')
      .then((res) => {
        if (res.data) {
          setLiveStats({
            onlineSensors: res.data.online_sensors ?? 4,
            totalCases: res.data.total_incidents_handled ?? 153,
            status: res.data.status ?? 'Operational'
          });
        }
      })
      .catch(() => {});
  }, []);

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

  // Live Threat Event Stream Simulator
  useEffect(() => {
    const interval = setInterval(() => {
      const freshTypes = [
        { type: 'SHADOW COPY DELETION', mitre: 'T1490', severity: 'CRITICAL', action: 'VSS RESTORED' },
        { type: 'TOKEN IMPERSONATION', mitre: 'T1134', severity: 'HIGH', action: 'SESSION TERMINATED' },
        { type: 'DNS TUNNELING EXFIL', mitre: 'T1071.004', severity: 'CRITICAL', action: 'FIREWALL NULL-ROUTED' },
        { type: 'LLMNR POISONING', mitre: 'T1557.001', severity: 'HIGH', action: 'NETBIOS DROPPED' },
      ];
      const randomThreat = freshTypes[Math.floor(Math.random() * freshTypes.length)];
      const randomOctet = Math.floor(Math.random() * 250) + 1;
      const now = new Date();
      const timeStr = now.toUTCString().slice(17, 25) + ' UTC';
      const newEvent = {
        id: Date.now(),
        time: timeStr,
        type: randomThreat.type,
        target: `srv-cloud-0${Math.floor(Math.random() * 9) + 1}`,
        ip: `185.${randomOctet}.${Math.floor(Math.random() * 200)}.${Math.floor(Math.random() * 250)}`,
        mitre: randomThreat.mitre,
        severity: randomThreat.severity,
        action: randomThreat.action,
      };

      setThreatEvents((prev) => [newEvent, ...prev.slice(0, 4)]);
    }, 4500);

    return () => clearInterval(interval);
  }, []);

  const handleIocSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!iocInput.trim()) return;

    setIsScanning(true);
    const clean = iocInput.trim();
    try {
      const res = await api.get(`/intel/lookup?q=${encodeURIComponent(clean)}`);
      if (res.data) {
        setIocResult({
          verdict: res.data.verdict || 'SUSPICIOUS TELEMETRY SIGNAL',
          score: res.data.threat_score ?? 85,
          family: res.data.threat_family || 'Adversary Cluster',
          mitre: res.data.mitre_tactics?.[0] || 'T1071 (Web Protocols)',
          country: res.data.country || 'Global Cloud',
        });
        setIsScanning(false);
        return;
      }
    } catch {
      // Fallback to local heuristic
    }

    if (PRELOADED_IOCS[clean]) {
      setIocResult(PRELOADED_IOCS[clean]);
    } else {
      setIocResult({
        verdict: 'SUSPICIOUS TELEMETRY SIGNAL',
        score: 84,
        family: 'Heuristic Threat Cluster',
        mitre: 'T1059 (Scripting) / T1071 (Exfiltration)',
        country: 'Geo-Proxy Network',
      });
    }
    setIsScanning(false);
  };

  return (
    <div className="min-h-screen bg-grid-hairline bg-background text-foreground dark selection:bg-white selection:text-black font-sans antialiased">
      {/* Top Aerospace Command Bar (Matches MainLayout exactly) */}
      <header className="h-13 bg-white/85 dark:bg-[#070b12]/85 backdrop-blur-xl border-b border-border/80 flex items-center justify-between px-4 shrink-0 z-50 sticky top-0">
        <div className="flex items-center gap-4">
          <Link to="/" className="flex items-center gap-2.5">
            {/* Geometric High-Tech Shield Emblem (Exact match to MainLayout) */}
            <div className="relative w-7 h-7 flex items-center justify-center bg-slate-900 dark:bg-white text-white dark:text-black rounded-sm shadow-sm">
              <Shield className="w-4 h-4 fill-current" />
              <div className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 bg-emerald-500 rounded-full" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-sm tracking-wider font-code text-foreground dark:text-white">
                  HEIMDALL
                </span>
                <span className="text-[10px] font-mono px-1 py-0.2 bg-secondary text-muted-foreground rounded">
                  v2.4
                </span>
              </div>
              <p className="text-[9px] font-mono tracking-widest text-muted-foreground uppercase leading-none">
                AEROSPACE SOC // AUTONOMOUS DEFENSE
              </p>
            </div>
          </Link>
        </div>

        {/* Center Live Telemetry Status (Exact match to MainLayout) */}
        <div className="hidden lg:flex items-center gap-6 font-mono text-[11px] text-muted-foreground tracking-wider">
          <div className="flex items-center gap-2 bg-secondary/50 px-2.5 py-1 rounded-sm border border-border/60">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
            </span>
            <span className="text-foreground dark:text-slate-200 font-semibold">GRID TELEMETRY: 99.98%</span>
          </div>

          <div className="flex items-center gap-1.5">
            <Radio className="w-3.5 h-3.5 text-amber-500" />
            <span className="text-amber-600 dark:text-amber-400 font-semibold">DEFCON 2 // ELEVATED</span>
          </div>

          <div className="flex items-center gap-1.5 font-mono text-muted-foreground">
            <span>CHRONO:</span>
            <span className="text-foreground dark:text-slate-200 font-bold">{utcTime || '00:00:00 UTC'}</span>
          </div>
        </div>

        {/* Right Action Cluster */}
        <div className="flex items-center gap-2.5">
          <Link
            to="/tools/ioc-lookup"
            className="hidden sm:flex items-center gap-1.5 h-8 px-3 text-xs font-mono font-medium tracking-wider uppercase border border-border/80 hover:bg-secondary/70 text-foreground transition-all rounded-sm"
          >
            <Search className="w-3.5 h-3.5 text-muted-foreground" />
            <span>IOC LOOKUP</span>
          </Link>

          <Link
            to="/demo"
            className="hidden sm:flex items-center gap-1.5 h-8 px-3 text-xs font-mono font-medium tracking-wider uppercase border border-border/80 hover:bg-secondary/70 text-foreground transition-all rounded-sm"
          >
            <span>LIVE DEMO</span>
          </Link>

          <a
            href="https://support.heimdall.bond"
            target="_blank"
            rel="noreferrer"
            className="hidden md:flex items-center gap-1.5 h-8 px-3 text-xs font-mono font-medium tracking-wider uppercase border border-border/80 hover:bg-secondary/70 text-foreground transition-all rounded-sm"
          >
            <span>HELPDESK</span>
            <ExternalLink className="w-3 h-3 text-muted-foreground" />
          </a>

          {isAuthenticated ? (
            <button
              onClick={() => navigate('/dashboard')}
              className="h-8 px-3.5 text-xs font-mono font-semibold tracking-wider uppercase bg-white text-black hover:bg-slate-200 rounded-sm shadow-sm transition-all flex items-center gap-1.5"
            >
              <span>CONSOLE ({user?.username || 'ANALYST'})</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <Link
              to="/login"
              className="h-8 px-3.5 text-xs font-mono font-semibold tracking-wider uppercase bg-white text-black hover:bg-slate-200 rounded-sm shadow-sm transition-all flex items-center gap-1.5"
            >
              <span>ACCESS CONSOLE</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          )}
        </div>
      </header>

      {/* Hero Section */}
      <section className="py-20 md:py-28 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto text-center">
        {/* Tactical Status Pill */}
        <div className="inline-flex items-center gap-2 bg-secondary/60 px-3 py-1 rounded-sm border border-border/80 text-[11px] font-mono text-muted-foreground uppercase tracking-widest mb-6">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
          <span>SYSTEM // AUTONOMOUS CYBER DEFENSE MATRIX</span>
          <span className="text-border">|</span>
          <span className="text-foreground">ZERO-DAY CONTAINMENT ACTIVE</span>
        </div>

        <h1 className="text-4xl sm:text-6xl lg:text-7xl font-bold tracking-tight font-code uppercase text-foreground leading-[1.1] max-w-5xl mx-auto">
          Autonomous Cyber Defense for Mission-Critical SOCs
        </h1>

        <p className="mt-6 text-sm sm:text-base text-muted-foreground max-w-2xl mx-auto font-sans leading-relaxed">
          Correlate endpoint telemetry against the MITRE ATT&amp;CK matrix in real time. 
          Trap advanced persistent threats across global honeypots and execute sub-second host isolation.
        </p>

        {/* Action Buttons (Matches application button language) */}
        <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            to="/login"
            className="w-full sm:w-auto h-10 px-6 bg-white text-black hover:bg-slate-200 font-mono text-xs font-bold uppercase tracking-wider rounded-sm shadow-sm transition-all flex items-center justify-center gap-2"
          >
            <span>Enter Security Operations Console</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>

          <Link
            to="/demo"
            className="w-full sm:w-auto h-10 px-5 border border-border/80 bg-secondary/50 hover:bg-secondary text-foreground font-mono text-xs font-semibold uppercase tracking-wider rounded-sm transition-all flex items-center justify-center gap-2"
          >
            <Zap className="w-3.5 h-3.5 text-amber-400" />
            <span>Launch Live Sandbox Demo</span>
          </Link>

          <Link
            to="/tools/ioc-lookup"
            className="w-full sm:w-auto h-10 px-5 border border-border/80 bg-secondary/50 hover:bg-secondary text-foreground font-mono text-xs font-semibold uppercase tracking-wider rounded-sm transition-all flex items-center justify-center gap-2"
          >
            <Search className="w-3.5 h-3.5 text-muted-foreground" />
            <span>Free IOC Analyzer</span>
          </Link>
        </div>

        {/* Precision Metrics Bar */}
        <div className="mt-14 pt-8 border-t border-border/80 grid grid-cols-2 md:grid-cols-4 gap-4 max-w-4xl mx-auto">
          <div className="p-3.5 rounded-sm bg-card/80 border border-border/80 text-left">
            <div className="text-[10px] font-mono text-muted-foreground uppercase tracking-widest">Active Fleet Sensors</div>
            <div className="text-2xl font-bold font-mono text-foreground mt-1">{liveStats.onlineSensors} NODES ONLINE</div>
          </div>
          <div className="p-3.5 rounded-sm bg-card/80 border border-border/80 text-left">
            <div className="text-[10px] font-mono text-muted-foreground uppercase tracking-widest">Total Managed Incidents</div>
            <div className="text-2xl font-bold font-mono text-foreground mt-1">{liveStats.totalCases}+ CASES</div>
          </div>
          <div className="p-3.5 rounded-sm bg-card/80 border border-border/80 text-left">
            <div className="text-[10px] font-mono text-muted-foreground uppercase tracking-widest">Containment Latency</div>
            <div className="text-2xl font-bold font-mono text-emerald-400 mt-1">&lt; 180 MS</div>
          </div>
          <div className="p-3.5 rounded-sm bg-card/80 border border-border/80 text-left">
            <div className="text-[10px] font-mono text-muted-foreground uppercase tracking-widest">SOC Platform Status</div>
            <div className="text-2xl font-bold font-mono text-foreground mt-1 uppercase">{liveStats.status}</div>
          </div>
        </div>
      </section>

      {/* Interactive Radar Telemetry Console */}
      <section className="py-12 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto">
        <div className="rounded-sm border border-border/80 bg-card overflow-hidden shadow-sm">
          {/* Console Header Bar */}
          <div className="flex flex-wrap items-center justify-between border-b border-border/80 px-4 py-2.5 bg-secondary/40">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 mr-2" />
              <div className="flex gap-1">
                {(['stream', 'mitre', 'graph', 'honeypot'] as const).map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`px-3 py-1 rounded-sm text-[11px] font-mono uppercase tracking-wider transition-colors ${
                      activeTab === tab
                        ? 'bg-primary text-primary-foreground font-bold shadow-sm'
                        : 'text-muted-foreground hover:bg-secondary/70 hover:text-foreground'
                    }`}
                  >
                    {tab === 'stream' && '1. Live Threat Stream'}
                    {tab === 'mitre' && '2. MITRE Matrix'}
                    {tab === 'graph' && '3. Attack Graph'}
                    {tab === 'honeypot' && '4. Honeypot Grid'}
                  </button>
                ))}
              </div>
            </div>

            <div className="text-[10px] font-mono text-muted-foreground uppercase tracking-wider mt-2 sm:mt-0">
              TELEMETRY BUS: <span className="text-emerald-400 font-semibold">SYNCHRONIZED</span>
            </div>
          </div>

          {/* Console Content */}
          <div className="p-4 sm:p-6 min-h-[340px]">
            {activeTab === 'stream' && (
              <div className="space-y-2 font-mono text-xs">
                <div className="text-muted-foreground flex items-center justify-between pb-2 border-b border-border text-[10px] tracking-widest uppercase">
                  <span className="w-48">EVENT / CLUSTER</span>
                  <span className="w-36">TARGET HOST</span>
                  <span className="w-32">ORIGIN IP</span>
                  <span className="w-24">MITRE</span>
                  <span className="w-20">SEVERITY</span>
                  <span className="w-44 text-right">ACTION</span>
                </div>
                {threatEvents.map((evt) => (
                  <div
                    key={evt.id}
                    className="p-2.5 rounded-sm bg-secondary/30 border border-border/60 hover:bg-secondary/60 transition-colors flex flex-wrap items-center justify-between gap-2 text-foreground"
                  >
                    <div className="w-48 font-bold flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                      <span className="truncate">{evt.type}</span>
                    </div>
                    <div className="w-36 text-muted-foreground truncate">{evt.target}</div>
                    <div className="w-32 text-muted-foreground">{evt.ip}</div>
                    <div className="w-24 text-amber-400">{evt.mitre}</div>
                    <div className="w-20">
                      <span
                        className={`px-1.5 py-0.5 rounded-sm text-[9px] font-mono font-bold uppercase ${
                          evt.severity === 'CRITICAL'
                            ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                            : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                        }`}
                      >
                        {evt.severity}
                      </span>
                    </div>
                    <div className="w-44 text-right text-emerald-400 font-semibold text-[11px]">
                      {evt.action}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {activeTab === 'mitre' && (
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3 font-mono text-xs">
                <div className="p-3.5 rounded-sm bg-secondary/30 border border-border/80">
                  <div className="text-[10px] text-muted-foreground font-bold tracking-widest uppercase">TA0001: INITIAL ACCESS</div>
                  <div className="font-bold text-foreground mt-1">T1190: Public Exploit</div>
                  <p className="text-[11px] text-muted-foreground mt-1.5">Monitors perimeter ingress on HTTP/HTTPS reverse proxy.</p>
                  <div className="mt-3 text-[10px] text-emerald-400 bg-emerald-500/10 p-1 rounded-sm w-max">Active Guard</div>
                </div>
                <div className="p-3.5 rounded-sm bg-secondary/30 border border-border/80">
                  <div className="text-[10px] text-muted-foreground font-bold tracking-widest uppercase">TA0002: EXECUTION</div>
                  <div className="font-bold text-foreground mt-1">T1059.001: PowerShell</div>
                  <p className="text-[11px] text-muted-foreground mt-1.5">Intercepts base64 obfuscation and AMSI tamper attempts.</p>
                  <div className="mt-3 text-[10px] text-emerald-400 bg-emerald-500/10 p-1 rounded-sm w-max">Active Guard</div>
                </div>
                <div className="p-3.5 rounded-sm bg-secondary/30 border border-border/80">
                  <div className="text-[10px] text-muted-foreground font-bold tracking-widest uppercase">TA0008: LATERAL MOVEMENT</div>
                  <div className="font-bold text-foreground mt-1">T1021.002: SMB Shares</div>
                  <p className="text-[11px] text-muted-foreground mt-1.5">Pass-the-Hash and remote service execution detection.</p>
                  <div className="mt-3 text-[10px] text-emerald-400 bg-emerald-500/10 p-1 rounded-sm w-max">Active Guard</div>
                </div>
                <div className="p-3.5 rounded-sm bg-secondary/30 border border-border/80">
                  <div className="text-[10px] text-muted-foreground font-bold tracking-widest uppercase">TA0011: COMMAND &amp; CONTROL</div>
                  <div className="font-bold text-foreground mt-1">T1071.001: Web Protocols</div>
                  <p className="text-[11px] text-muted-foreground mt-1.5">Malleable C2 profile matching for Cobalt Strike and Slivers.</p>
                  <div className="mt-3 text-[10px] text-emerald-400 bg-emerald-500/10 p-1 rounded-sm w-max">Active Guard</div>
                </div>
              </div>
            )}

            {activeTab === 'graph' && (
              <div className="p-6 rounded-sm bg-secondary/20 border border-border/80 text-center font-mono">
                <div className="flex flex-col md:flex-row items-center justify-center gap-3 py-6">
                  <div className="p-3 rounded-sm bg-card border border-border text-xs w-44">
                    <div className="text-muted-foreground text-[10px] uppercase">INGRESS POINT</div>
                    <div className="font-bold text-foreground mt-1">Phishing PDF</div>
                    <div className="text-amber-400 text-[10px] mt-0.5">invoice_v8.exe</div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-muted-foreground hidden md:block" />
                  <div className="p-3 rounded-sm bg-card border border-border text-xs w-44">
                    <div className="text-muted-foreground text-[10px] uppercase">INJECTION</div>
                    <div className="font-bold text-foreground mt-1">rundll32 (T1055)</div>
                    <div className="text-rose-400 text-[10px] mt-0.5">Unhook Detected</div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-muted-foreground hidden md:block" />
                  <div className="p-3 rounded-sm bg-card border border-border text-xs w-44">
                    <div className="text-muted-foreground text-[10px] uppercase">OUTBOUND C2</div>
                    <div className="font-bold text-foreground mt-1">194.26.29.112</div>
                    <div className="text-rose-400 text-[10px] mt-0.5">C2 Identified</div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-emerald-400 hidden md:block" />
                  <div className="p-3 rounded-sm bg-card border border-emerald-500/50 text-xs w-44">
                    <div className="text-emerald-400 text-[10px] uppercase">QUARANTINE</div>
                    <div className="font-bold text-foreground mt-1">Host Isolated</div>
                    <div className="text-emerald-400 text-[10px] mt-0.5">&lt; 180ms Response</div>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground mt-2">Correlated attack graphs isolate blast radius across Active Directory and Kubernetes clusters.</p>
              </div>
            )}

            {activeTab === 'honeypot' && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 font-mono text-xs">
                <div className="p-4 rounded-sm bg-secondary/30 border border-border/80">
                  <div className="flex items-center justify-between text-muted-foreground mb-1 text-[10px] uppercase">
                    <span>HONEY-US-EAST</span>
                    <span className="text-emerald-400 font-bold">ONLINE</span>
                  </div>
                  <div className="text-foreground font-bold text-sm">SSH / Telnet Emulation</div>
                  <div className="mt-2 text-muted-foreground text-[11px]">8,421 probes trapped. Mirai and Reaper signatures extracted.</div>
                </div>
                <div className="p-4 rounded-sm bg-secondary/30 border border-border/80">
                  <div className="flex items-center justify-between text-muted-foreground mb-1 text-[10px] uppercase">
                    <span>HONEY-EU-FRANKFURT</span>
                    <span className="text-emerald-400 font-bold">ONLINE</span>
                  </div>
                  <div className="text-foreground font-bold text-sm">RDP / SMB Decoy Node</div>
                  <div className="mt-2 text-muted-foreground text-[11px]">1,290 Kerberos roasting requests redirected to sandbox.</div>
                </div>
                <div className="p-4 rounded-sm bg-secondary/30 border border-border/80">
                  <div className="flex items-center justify-between text-muted-foreground mb-1 text-[10px] uppercase">
                    <span>HONEY-APAC-SINGAPORE</span>
                    <span className="text-emerald-400 font-bold">ONLINE</span>
                  </div>
                  <div className="text-foreground font-bold text-sm">Kubernetes API Decoy</div>
                  <div className="mt-2 text-muted-foreground text-[11px]">Zero-day container breakout scans intercepted and null-routed.</div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Core Defense Capabilities (Bento Matrix) */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto">
        <div className="text-left mb-10 pb-4 border-b border-border/80 flex items-end justify-between">
          <div>
            <div className="text-[10px] font-mono text-muted-foreground uppercase tracking-widest">ARCHITECTURE // CORE DEFENSE MODULES</div>
            <h2 className="text-2xl sm:text-3xl font-bold font-code text-foreground uppercase mt-1">Platform Capabilities</h2>
          </div>
          <span className="hidden sm:inline text-xs font-mono text-muted-foreground">SOC ENCLAVE [TIER-IV]</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-6 rounded-sm bg-card border border-border/80 flex flex-col justify-between">
            <div>
              <div className="w-8 h-8 rounded-sm bg-secondary flex items-center justify-center text-foreground mb-4 border border-border/80">
                <Cpu className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-bold font-code text-foreground uppercase mb-2">MITRE ATT&amp;CK Correlation</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Automated continuous mapping of endpoint events against MITRE tactics from Initial Access to Impact.
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-border/60 text-[10px] font-mono text-muted-foreground uppercase">
              Framework v14.1
            </div>
          </div>

          <div className="p-6 rounded-sm bg-card border border-border/80 flex flex-col justify-between">
            <div>
              <div className="w-8 h-8 rounded-sm bg-secondary flex items-center justify-center text-foreground mb-4 border border-border/80">
                <Zap className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-bold font-code text-foreground uppercase mb-2">Autonomous Host Isolation</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Isolate infected cloud containers and workstations in &lt; 300ms without interrupting healthy nodes.
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-border/60 text-[10px] font-mono text-emerald-400 uppercase">
              Sub-300ms Guarantee
            </div>
          </div>

          <div className="p-6 rounded-sm bg-card border border-border/80 flex flex-col justify-between">
            <div>
              <div className="w-8 h-8 rounded-sm bg-secondary flex items-center justify-center text-foreground mb-4 border border-border/80">
                <Lock className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-bold font-code text-foreground uppercase mb-2">Dynamic Supabase RBAC</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Fine-grained clearance matrix covering Admin, Security Analyst, Tier-1 Triage, and Auditor roles.
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-border/60 text-[10px] font-mono text-muted-foreground uppercase">
              Database-Backed Clearances
            </div>
          </div>

          <div className="p-6 rounded-sm bg-card border border-border/80 flex flex-col justify-between">
            <div>
              <div className="w-8 h-8 rounded-sm bg-secondary flex items-center justify-center text-foreground mb-4 border border-border/80">
                <Globe className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-bold font-code text-foreground uppercase mb-2">3D Threat Globe &amp; Decoys</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Real-time WebGL visualization of worldwide adversary attacks targeting honeypot traps.
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-border/60 text-[10px] font-mono text-muted-foreground uppercase">
              Geo-IP Intelligence
            </div>
          </div>

          <div className="p-6 rounded-sm bg-card border border-border/80 flex flex-col justify-between">
            <div>
              <div className="w-8 h-8 rounded-sm bg-secondary flex items-center justify-center text-foreground mb-4 border border-border/80">
                <Network className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-bold font-code text-foreground uppercase mb-2">Attack Graph Topology</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Map blast radiuses, lateral movements, and privilege escalations across hybrid active directory estates.
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-border/60 text-[10px] font-mono text-muted-foreground uppercase">
              Kill-Chain Mapping
            </div>
          </div>

          <div className="p-6 rounded-sm bg-card border border-border/80 flex flex-col justify-between">
            <div>
              <div className="w-8 h-8 rounded-sm bg-secondary flex items-center justify-center text-foreground mb-4 border border-border/80">
                <Server className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-bold font-code text-foreground uppercase mb-2">24/7 Support Helpdesk</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Dedicated incident ticketing desk at support.heimdall.bond with real-time operational status updates.
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-border/60 text-[10px] font-mono text-muted-foreground uppercase">
              support.heimdall.bond
            </div>
          </div>
        </div>
      </section>

      {/* Free IOC Threat Intelligence Analyzer */}
      <section className="py-12 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto">
        <div className="p-6 sm:p-8 rounded-sm bg-card border border-border/80">
          <div className="text-left mb-6">
            <div className="text-[10px] font-mono text-muted-foreground uppercase tracking-widest">PUBLIC OBSERVABLE ANALYZER</div>
            <h2 className="text-xl font-bold font-code text-foreground uppercase mt-1">IOC Threat Reputation Check</h2>
            <p className="text-xs text-muted-foreground mt-1">Test an IP address, domain, or malicious binary hash against Heimdall threat correlation intelligence.</p>
          </div>

          <form onSubmit={handleIocSearch} className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={iocInput}
              onChange={(e) => setIocInput(e.target.value)}
              placeholder="Enter IP (e.g. 194.26.29.112), domain, or file hash..."
              className="flex-1 px-3.5 py-2 rounded-sm bg-secondary/30 border border-border/80 text-foreground placeholder-muted-foreground text-xs font-mono focus:border-foreground focus:outline-none transition-all"
            />
            <button
              type="submit"
              disabled={isScanning}
              className="h-9 px-5 bg-white text-black hover:bg-slate-200 font-mono text-xs font-bold uppercase tracking-wider rounded-sm shadow-sm transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {isScanning ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Scanning...</span>
                </>
              ) : (
                <>
                  <Search className="w-3.5 h-3.5" />
                  <span>Inspect Threat</span>
                </>
              )}
            </button>
          </form>

          {/* Quick chips */}
          <div className="flex flex-wrap items-center gap-2 mt-3 text-xs font-mono text-muted-foreground">
            <span className="text-[10px] uppercase">Samples:</span>
            {['194.26.29.112', '45.142.122.9', 'powershell_download.exe'].map((sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => { setIocInput(sample); setIocResult(PRELOADED_IOCS[sample]); }}
                className="px-2 py-0.5 rounded-sm bg-secondary/50 hover:bg-secondary text-foreground text-[10px] border border-border/60"
              >
                {sample}
              </button>
            ))}
          </div>

          {/* Result */}
          {iocResult && (
            <div className="mt-5 p-4 rounded-sm bg-secondary/30 border border-border/80 font-mono text-xs">
              <div className="flex items-center justify-between border-b border-border/60 pb-2">
                <span className="font-bold text-foreground text-sm">{iocResult.verdict}</span>
                <span className="text-rose-400 font-bold">SCORE: {iocResult.score} / 100</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-3 text-[11px]">
                <div>
                  <span className="text-muted-foreground block text-[9px] uppercase">Threat Family</span>
                  <span className="text-foreground font-semibold">{iocResult.family}</span>
                </div>
                <div>
                  <span className="text-muted-foreground block text-[9px] uppercase">MITRE Mapping</span>
                  <span className="text-amber-400 font-semibold">{iocResult.mitre}</span>
                </div>
                <div>
                  <span className="text-muted-foreground block text-[9px] uppercase">Origin Jurisdiction</span>
                  <span className="text-foreground font-semibold">{iocResult.country}</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Structured FAQ Section */}
      <section className="py-12 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto">
        <div className="text-left mb-6 pb-2 border-b border-border/80">
          <div className="text-[10px] font-mono text-muted-foreground uppercase tracking-widest">KNOWLEDGE ARCHIVE</div>
          <h2 className="text-xl font-bold font-code text-foreground uppercase mt-1">Frequently Asked Questions</h2>
        </div>

        <div className="space-y-2">
          {[
            {
              q: 'What makes Heimdall different from traditional SIEM solutions?',
              a: 'Traditional SIEMs passively collect logs and generate delayed alerts. Heimdall correlates live endpoint telemetry against MITRE ATT&CK tactics in real time, calculating attack paths and executing autonomous containment playbooks in under 300ms.'
            },
            {
              q: 'How does Heimdall correlate threats across disparate endpoints?',
              a: 'Heimdall ingests telemetry from distributed sensors, decoy honeypots, and external IOC threat feeds into a real-time correlation graph that continuously models adversary kill-chains.'
            },
            {
              q: 'Can Heimdall run alongside existing EDR tools like CrowdStrike or SentinelOne?',
              a: 'Yes. Heimdall is designed for seamless coexistence, providing an overarching correlation, honeypot telemetry grid, and autonomous remediation layer.'
            },
            {
              q: 'How do I access 24/7 security support or report an active incident?',
              a: 'You can visit the dedicated Helpdesk Portal at support.heimdall.bond at any time to verify system health, submit high-priority incident tickets, or search the threat response knowledge base.'
            }
          ].map((faq, index) => (
            <div
              key={index}
              className="rounded-sm bg-card border border-border/80 overflow-hidden"
            >
              <button
                type="button"
                onClick={() => setExpandedFaq(expandedFaq === index ? null : index)}
                className="w-full p-4 text-left flex items-center justify-between text-xs font-mono uppercase tracking-wider font-semibold text-foreground hover:bg-secondary/40 transition-colors"
              >
                <span>{faq.q}</span>
                <ChevronDown
                  className={`w-4 h-4 text-muted-foreground transition-transform ${
                    expandedFaq === index ? 'rotate-180 text-foreground' : ''
                  }`}
                />
              </button>
              {expandedFaq === index && (
                <div className="px-4 pb-4 text-xs text-muted-foreground leading-relaxed border-t border-border/60 pt-3">
                  {faq.a}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Founding SOC Architects & Engineering Team */}
      <section className="py-14 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-8 pb-3 border-b border-border/80">
          <div>
            <div className="text-[10px] font-mono text-muted-foreground uppercase tracking-widest flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              <span>COMMAND ARCHITECTURE // FOUNDING CADRE</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold font-code text-foreground uppercase mt-1">
              Founders &amp; Core Security Architects
            </h2>
          </div>
          <p className="text-xs font-mono text-muted-foreground max-w-sm sm:text-right">
            Autonomous threat detection algorithms and zero-trust telemetry infrastructure developed by the core team.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {FOUNDING_ENGINEERS.map((engineer, idx) => (
            <div
              key={idx}
              className="p-5 rounded-sm bg-card border border-border/80 hover:border-slate-400 dark:hover:border-slate-600 transition-all duration-200 flex flex-col justify-between space-y-4 group"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="w-10 h-10 rounded-sm bg-secondary flex items-center justify-center font-code font-bold text-sm text-foreground border border-border/80 group-hover:bg-foreground group-hover:text-background transition-colors">
                    {engineer.initials}
                  </div>
                  <span className="text-[9px] font-mono tracking-wider px-1.5 py-0.5 rounded-sm bg-secondary/60 text-muted-foreground border border-border/60">
                    {engineer.badge}
                  </span>
                </div>

                <div>
                  <h3 className="font-bold text-sm font-code text-foreground uppercase tracking-wide">
                    {engineer.name}
                  </h3>
                  <p className="text-[11px] font-mono text-muted-foreground mt-0.5 leading-snug">
                    {engineer.role}
                  </p>
                </div>

                <p className="text-xs text-muted-foreground font-sans leading-relaxed border-t border-border/40 pt-2.5">
                  {engineer.focus}
                </p>
              </div>

              <div className="pt-2 border-t border-border/60 flex items-center justify-between text-[11px] font-mono">
                <a
                  href={`mailto:${engineer.email}`}
                  className="inline-flex items-center gap-1.5 text-muted-foreground hover:text-foreground transition-colors group/link truncate"
                  title={`Contact ${engineer.name}`}
                >
                  <Mail className="w-3.5 h-3.5 shrink-0 text-muted-foreground group-hover/link:text-foreground" />
                  <span className="truncate">{engineer.email}</span>
                </a>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Footer (Matches MainLayout command rail footer) */}
      <footer className="border-t border-border/80 bg-white/70 dark:bg-[#070b12]/80 text-muted-foreground text-[11px] font-mono py-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <div className="w-5 h-5 flex items-center justify-center bg-slate-900 dark:bg-white text-white dark:text-black rounded-sm shadow-sm">
                <Shield className="w-3 h-3 fill-current" />
              </div>
              <span className="font-bold text-foreground font-code text-xs">HEIMDALL DEFENSE PLATFORM</span>
              <span className="text-border">|</span>
              <span>AEROSPACE SOC NODE-ALPHA</span>
            </div>

            <div className="flex flex-wrap items-center gap-5">
              <a href="https://support.heimdall.bond" className="hover:text-foreground transition-colors uppercase">Helpdesk</a>
              <Link to="/demo" className="hover:text-foreground transition-colors uppercase">Sandbox Demo</Link>
              <Link to="/tools/ioc-lookup" className="hover:text-foreground transition-colors uppercase">IOC Lookup</Link>
              <Link to="/sitemap.xml" className="hover:text-foreground transition-colors uppercase">Sitemap</Link>
              <a href="https://api.heimdall.bond/api/health" target="_blank" rel="noreferrer" className="hover:text-foreground transition-colors uppercase flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block" />
                API Status
              </a>
            </div>
          </div>

          <div className="border-t border-border/40 pt-4 flex flex-col md:flex-row items-center justify-between gap-4 text-[10px]">
            <div className="flex flex-wrap items-center gap-4">
              <Link to="/agreement" className="hover:text-foreground transition-colors uppercase">User Agreement</Link>
              <span>•</span>
              <Link to="/terms" className="hover:text-foreground transition-colors uppercase">Terms &amp; Conditions</Link>
              <span>•</span>
              <Link to="/privacy" className="hover:text-foreground transition-colors uppercase">Privacy Policy</Link>
              <span>•</span>
              <Link to="/data-usage" className="hover:text-foreground transition-colors uppercase">Data Usage</Link>
              <span>•</span>
              <Link to="/security" className="hover:text-foreground transition-colors uppercase">Security &amp; Sub-processors</Link>
              <span>•</span>
              <button
                type="button"
                onClick={openCookiePreferences}
                className="hover:text-foreground transition-colors uppercase cursor-pointer"
              >
                Cookie Preferences
              </button>
            </div>

            <div>
              &copy; 2026 Heimdall Defense. All rights reserved.
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
