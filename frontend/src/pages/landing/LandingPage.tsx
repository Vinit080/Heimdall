import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Shield,
  ShieldAlert,
  ShieldCheck,
  Terminal,
  Activity,
  Network,
  Cpu,
  Lock,
  ArrowRight,
  ExternalLink,
  Globe,
  Zap,
  Server,
  ChevronDown,
  Radio,
  Search,
  CheckCircle2,
  RefreshCw
} from 'lucide-react';
import { useAuthStore } from '@/store/authStore';

// Simulated Real-time Threat Stream
const INITIAL_THREAT_EVENTS = [
  { id: 1, time: 'Just now', type: 'C2 Beaconing', target: 'srv-prod-auth-02', ip: '194.26.29.112', mitre: 'T1071.001', severity: 'Critical', action: 'Auto-Isolated in 180ms' },
  { id: 2, time: '12s ago', type: 'Brute Force Spray', target: 'vpn-gateway-ap', ip: '45.142.122.9', mitre: 'T1110.003', severity: 'High', action: 'IP Quarantined' },
  { id: 3, time: '45s ago', type: 'Kerberoasting Attack', target: 'dc01.corp.internal', ip: '10.240.12.88', mitre: 'T1558.003', severity: 'Critical', action: 'Ticket Revoked' },
  { id: 4, time: '1m ago', type: 'PowerShell In-Memory DLL', target: 'ws-fin-891', ip: '185.220.101.5', mitre: 'T1059.001', severity: 'High', action: 'Process Terminated' },
  { id: 5, time: '2m ago', type: 'Honeypot Trap Trigger', target: 'honey-ssh-fra', ip: '89.248.165.73', mitre: 'T1046', severity: 'Medium', action: 'Signature Fingerprinted' },
];

const PRELOADED_IOCS: Record<string, { verdict: string; score: number; family: string; mitre: string; country: string }> = {
  '194.26.29.112': { verdict: 'Malicious C2 Node', score: 98, family: 'Cobalt Strike 4.9', mitre: 'T1071 (Application Layer Protocol)', country: 'Netherlands' },
  '45.142.122.9': { verdict: 'Active Threat Scanner', score: 92, family: 'Mirai / SSH Brute Force', mitre: 'T1110 (Brute Force)', country: 'Russia' },
  'powershell_download.exe': { verdict: 'Weaponized Dropper', score: 99, family: 'Qakbot Payload Loader', mitre: 'T1059.001 (Command & Scripting Interpreter)', country: 'Global' },
};

export default function LandingPage() {
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuthStore();
  const [activeTab, setActiveTab] = useState<'stream' | 'mitre' | 'graph' | 'honeypot'>('stream');
  const [threatEvents, setThreatEvents] = useState(INITIAL_THREAT_EVENTS);
  const [iocInput, setIocInput] = useState('194.26.29.112');
  const [iocResult, setIocResult] = useState<typeof PRELOADED_IOCS[string] | null>(PRELOADED_IOCS['194.26.29.112']);
  const [isScanning, setIsScanning] = useState(false);
  const [expandedFaq, setExpandedFaq] = useState<number | null>(0);

  // Live Threat Event Stream Simulator
  useEffect(() => {
    const interval = setInterval(() => {
      const freshTypes = [
        { type: 'Shadow Copy Deletion', mitre: 'T1490', severity: 'Critical', action: 'VSS Restored' },
        { type: 'Unauthorized Token Impersonation', mitre: 'T1134', severity: 'High', action: 'Session Terminated' },
        { type: 'DNS Tunneling Exfiltration', mitre: 'T1071.004', severity: 'Critical', action: 'Firewall Null-Routed' },
        { type: 'LLMNR/NBT-NS Poisoning', mitre: 'T1557.001', severity: 'High', action: 'NetBIOS Suppressed' },
      ];
      const randomThreat = freshTypes[Math.floor(Math.random() * freshTypes.length)];
      const randomOctet = Math.floor(Math.random() * 250) + 1;
      const newEvent = {
        id: Date.now(),
        time: 'Just now',
        type: randomThreat.type,
        target: `srv-cloud-0${Math.floor(Math.random() * 9) + 1}`,
        ip: `185.${randomOctet}.${Math.floor(Math.random() * 200)}.${Math.floor(Math.random() * 250)}`,
        mitre: randomThreat.mitre,
        severity: randomThreat.severity,
        action: randomThreat.action,
      };

      setThreatEvents((prev) => [newEvent, ...prev.slice(0, 5)]);
    }, 4500);

    return () => clearInterval(interval);
  }, []);

  const handleIocSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!iocInput.trim()) return;

    setIsScanning(true);
    setTimeout(() => {
      const clean = iocInput.trim();
      if (PRELOADED_IOCS[clean]) {
        setIocResult(PRELOADED_IOCS[clean]);
      } else {
        setIocResult({
          verdict: 'Suspicious Telemetry Signal',
          score: 84,
          family: 'Unknown Adversary Cluster (Heuristic Detection)',
          mitre: 'T1059 (Scripting Execution) / T1071 (Exfiltration)',
          country: 'Geo-Proxy Network',
        });
      }
      setIsScanning(false);
    }, 600);
  };

  return (
    <div className="min-h-screen bg-[#030712] text-slate-100 selection:bg-cyan-500/30 selection:text-cyan-200">
      {/* Background Cyber Ambient Glows */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
        <div className="absolute -top-40 left-1/2 -translate-x-1/2 w-[1000px] h-[550px] bg-gradient-to-b from-cyan-500/10 via-emerald-500/5 to-transparent blur-3xl opacity-60" />
        <div className="absolute top-1/3 -left-48 w-96 h-96 bg-indigo-500/10 blur-[120px] rounded-full" />
        <div className="absolute top-2/3 -right-48 w-96 h-96 bg-cyan-500/10 blur-[120px] rounded-full" />
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b0a_1px,transparent_1px),linear-gradient(to_bottom,#1e293b0a_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)]" />
      </div>

      {/* Navigation Header */}
      <header className="sticky top-0 z-50 backdrop-blur-xl bg-[#030712]/80 border-b border-slate-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          {/* Brand */}
          <Link to="/" className="flex items-center gap-3 group">
            <div className="relative w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500/20 to-emerald-500/10 border border-cyan-500/30 flex items-center justify-center p-2 group-hover:border-cyan-400 transition-colors shadow-[0_0_15px_rgba(6,182,212,0.15)]">
              <Shield className="w-6 h-6 text-cyan-400 group-hover:scale-110 transition-transform" />
              <div className="absolute inset-0 rounded-xl bg-cyan-400/20 blur-sm -z-10 group-hover:opacity-100 opacity-50 transition-opacity" />
            </div>
            <div>
              <span className="text-xl font-bold tracking-tight font-heading text-white flex items-center gap-2">
                HEIMDALL
                <span className="text-[10px] tracking-widest font-mono font-semibold px-2 py-0.5 rounded-full bg-cyan-950/80 text-cyan-400 border border-cyan-500/30 uppercase">
                  v2.4 Enterprise
                </span>
              </span>
              <p className="text-xs text-slate-400 font-mono tracking-tight">Autonomous Defense Platform</p>
            </div>
          </Link>

          {/* Center Links */}
          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-300">
            <a href="#capabilities" className="hover:text-cyan-400 transition-colors">Platform Capabilities</a>
            <a href="#live-telemetry" className="hover:text-cyan-400 transition-colors flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              Live Radar
            </a>
            <a href="#architecture" className="hover:text-cyan-400 transition-colors">Architecture</a>
            <a href="#ioc-sandbox" className="hover:text-cyan-400 transition-colors">IOC Analyzer</a>
            <a
              href="https://support.heimdall.bond"
              target="_blank"
              rel="noreferrer"
              className="text-slate-300 hover:text-cyan-400 transition-colors flex items-center gap-1.5"
            >
              24/7 Helpdesk
              <ExternalLink className="w-3.5 h-3.5 text-slate-500" />
            </a>
          </nav>

          {/* Right Action */}
          <div className="flex items-center gap-3">
            {isAuthenticated ? (
              <button
                onClick={() => navigate('/dashboard')}
                className="px-5 py-2.5 rounded-lg bg-gradient-to-r from-cyan-500 to-emerald-500 text-slate-950 font-semibold text-sm hover:from-cyan-400 hover:to-emerald-400 shadow-[0_0_20px_rgba(6,182,212,0.3)] transition-all flex items-center gap-2"
              >
                <span>Console ({user?.username || 'Analyst'})</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-4 py-2 text-sm font-medium text-slate-300 hover:text-white transition-colors"
                >
                  Sign In
                </Link>
                <Link
                  to="/login"
                  className="px-5 py-2.5 rounded-lg bg-gradient-to-r from-cyan-500 to-emerald-500 text-slate-950 font-semibold text-sm hover:from-cyan-400 hover:to-emerald-400 shadow-[0_0_20px_rgba(6,182,212,0.3)] hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center gap-2"
                >
                  <span>Launch SOC Console</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="relative z-10">
        {/* HERO SECTION */}
        <section className="pt-20 pb-24 md:pt-28 md:pb-32 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto text-center">
          {/* Live Status Pill */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-slate-900/90 border border-cyan-500/30 text-xs font-mono text-cyan-300 mb-8 shadow-[0_0_15px_rgba(6,182,212,0.1)]">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
            <span>GLOBAL THREAT MATRIX ONLINE</span>
            <span className="text-slate-600">|</span>
            <span className="text-slate-400">Zero-Day Isolation Active</span>
          </div>

          <h1 className="text-4xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight font-heading max-w-5xl mx-auto leading-[1.1] text-white">
            Autonomous Cyber Defense for{' '}
            <span className="bg-gradient-to-r from-cyan-400 via-teal-300 to-emerald-400 bg-clip-text text-transparent">
              Mission-Critical SOC Operations
            </span>
          </h1>

          <p className="mt-6 text-lg sm:text-xl text-slate-400 max-w-3xl mx-auto leading-relaxed">
            Correlate endpoint telemetry against the <strong className="text-slate-200">MITRE ATT&CK Matrix</strong> in real time. 
            Trap adversaries across global honeypot grids and isolate compromised infrastructure in <strong className="text-cyan-300">&lt; 300 milliseconds</strong>.
          </p>

          {/* Primary CTAs */}
          <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              to="/login"
              className="w-full sm:w-auto px-8 py-4 rounded-xl bg-gradient-to-r from-cyan-500 via-teal-400 to-emerald-500 text-slate-950 font-bold text-base hover:from-cyan-400 hover:to-emerald-400 shadow-[0_0_30px_rgba(6,182,212,0.35)] transition-all flex items-center justify-center gap-3 group"
            >
              <ShieldCheck className="w-5 h-5 text-slate-950 group-hover:scale-110 transition-transform" />
              <span>Enter Security Operations Console</span>
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </Link>

            <a
              href="#live-telemetry"
              className="w-full sm:w-auto px-8 py-4 rounded-xl bg-slate-900/80 hover:bg-slate-800/90 border border-slate-700/80 hover:border-cyan-500/50 text-slate-200 font-semibold text-base transition-all flex items-center justify-center gap-2"
            >
              <Activity className="w-5 h-5 text-cyan-400" />
              <span>Inspect Live Threat Radar</span>
            </a>
          </div>

          {/* Live Trust Metrics Bar */}
          <div className="mt-16 pt-12 border-t border-slate-800/60 grid grid-cols-2 md:grid-cols-4 gap-6 max-w-4xl mx-auto">
            <div className="p-4 rounded-xl bg-slate-900/40 border border-slate-800/80">
              <div className="text-3xl font-extrabold font-mono text-cyan-400">4 / 4</div>
              <div className="text-xs text-slate-400 uppercase tracking-wider mt-1 font-semibold">Active Sensor Fleets</div>
            </div>
            <div className="p-4 rounded-xl bg-slate-900/40 border border-slate-800/80">
              <div className="text-3xl font-extrabold font-mono text-emerald-400">153+</div>
              <div className="text-xs text-slate-400 uppercase tracking-wider mt-1 font-semibold">Incidents Neutralized</div>
            </div>
            <div className="p-4 rounded-xl bg-slate-900/40 border border-slate-800/80">
              <div className="text-3xl font-extrabold font-mono text-cyan-300">&lt; 15 min</div>
              <div className="text-xs text-slate-400 uppercase tracking-wider mt-1 font-semibold">Average SecOps MTTR</div>
            </div>
            <div className="p-4 rounded-xl bg-slate-900/40 border border-slate-800/80">
              <div className="text-3xl font-extrabold font-mono text-purple-400">99.98%</div>
              <div className="text-xs text-slate-400 uppercase tracking-wider mt-1 font-semibold">Uptime Reliability SLA</div>
            </div>
          </div>
        </section>

        {/* INTERACTIVE TELEMETRY & RADAR SHOWCASE */}
        <section id="live-telemetry" className="py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
          <div className="text-center mb-10">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-cyan-950/60 border border-cyan-500/30 text-xs font-mono text-cyan-400 mb-3">
              <Radio className="w-3.5 h-3.5 animate-pulse" />
              LIVE TELEMETRY STREAM
            </div>
            <h2 className="text-3xl sm:text-4xl font-bold font-heading text-white">
              Real-Time Autonomous Telemetry Engine
            </h2>
            <p className="mt-3 text-slate-400 max-w-2xl mx-auto text-sm sm:text-base">
              Experience the engine that analyzes enterprise traffic, detects adversary intrusion techniques, and neutralizes attack vectors.
            </p>
          </div>

          {/* Interactive Radar Console Widget */}
          <div className="rounded-2xl border border-slate-800 bg-slate-950/90 shadow-[0_0_50px_rgba(0,0,0,0.8)] overflow-hidden">
            {/* Console Tab Bar */}
            <div className="flex flex-wrap items-center justify-between border-b border-slate-800 px-4 py-3 bg-slate-900/80">
              <div className="flex items-center gap-2">
                <div className="flex gap-1.5 mr-3">
                  <span className="w-3 h-3 rounded-full bg-red-500/80 inline-block" />
                  <span className="w-3 h-3 rounded-full bg-yellow-500/80 inline-block" />
                  <span className="w-3 h-3 rounded-full bg-emerald-500/80 inline-block" />
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => setActiveTab('stream')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-mono font-medium transition-all ${
                      activeTab === 'stream'
                        ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    1. Live Threat Stream
                  </button>
                  <button
                    onClick={() => setActiveTab('mitre')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-mono font-medium transition-all ${
                      activeTab === 'mitre'
                        ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    2. MITRE Matrix
                  </button>
                  <button
                    onClick={() => setActiveTab('graph')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-mono font-medium transition-all ${
                      activeTab === 'graph'
                        ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    3. Attack Graph
                  </button>
                  <button
                    onClick={() => setActiveTab('honeypot')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-mono font-medium transition-all ${
                      activeTab === 'honeypot'
                        ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    4. Honeypot Grid
                  </button>
                </div>
              </div>

              <div className="text-xs font-mono text-emerald-400 flex items-center gap-2 mt-2 sm:mt-0">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                ENGINE_STATUS: SYNCHRONIZED
              </div>
            </div>

            {/* Console Screen Body */}
            <div className="p-6 min-h-[380px]">
              {activeTab === 'stream' && (
                <div className="space-y-3 font-mono text-xs">
                  <div className="text-slate-400 mb-2 flex items-center justify-between pb-2 border-b border-slate-800">
                    <span>EVENT CLUSTER &amp; SIGNATURE</span>
                    <span>ATTACK TARGET</span>
                    <span>ORIGIN IP</span>
                    <span>MITRE TACTIC</span>
                    <span>SEVERITY</span>
                    <span>AUTOMATION ACTION</span>
                  </div>
                  {threatEvents.map((evt) => (
                    <div
                      key={evt.id}
                      className="p-3 rounded-lg bg-slate-900/60 border border-slate-800/80 hover:border-cyan-500/40 transition-colors flex flex-wrap items-center justify-between gap-3 text-slate-300"
                    >
                      <div className="flex items-center gap-2 w-48">
                        <ShieldAlert className="w-4 h-4 text-rose-400 flex-shrink-0" />
                        <span className="text-white font-semibold truncate">{evt.type}</span>
                      </div>
                      <div className="text-cyan-400 w-36 truncate">{evt.target}</div>
                      <div className="text-slate-400 w-32">{evt.ip}</div>
                      <div className="text-amber-300 w-24 px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/20 text-center">
                        {evt.mitre}
                      </div>
                      <div className="w-20">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                            evt.severity === 'Critical'
                              ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                              : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                          }`}
                        >
                          {evt.severity}
                        </span>
                      </div>
                      <div className="text-emerald-400 font-semibold flex items-center gap-1.5 w-48 justify-end">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {evt.action}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {activeTab === 'mitre' && (
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className="p-4 rounded-xl bg-slate-900/50 border border-cyan-500/30">
                    <div className="text-xs font-mono text-cyan-400 font-semibold mb-1">TA0001: INITIAL ACCESS</div>
                    <h3 className="font-bold text-white text-sm mb-2">T1190: Exploit Public-Facing App</h3>
                    <p className="text-xs text-slate-400">Ingress inspection on HTTP reverse-proxy endpoints with automatic IP containment.</p>
                    <div className="mt-3 text-[10px] font-mono text-emerald-400 bg-emerald-500/10 p-1.5 rounded">Detection Status: Active</div>
                  </div>
                  <div className="p-4 rounded-xl bg-slate-900/50 border border-cyan-500/30">
                    <div className="text-xs font-mono text-cyan-400 font-semibold mb-1">TA0002: EXECUTION</div>
                    <h3 className="font-bold text-white text-sm mb-2">T1059.001: PowerShell Scripts</h3>
                    <p className="text-xs text-slate-400">Monitors AMSI bypasses and obfuscated base64 encoded invocation parameters.</p>
                    <div className="mt-3 text-[10px] font-mono text-emerald-400 bg-emerald-500/10 p-1.5 rounded">Detection Status: Active</div>
                  </div>
                  <div className="p-4 rounded-xl bg-slate-900/50 border border-cyan-500/30">
                    <div className="text-xs font-mono text-cyan-400 font-semibold mb-1">TA0008: LATERAL MOVEMENT</div>
                    <h3 className="font-bold text-white text-sm mb-2">T1021.002: SMB / Windows Admin Shares</h3>
                    <p className="text-xs text-slate-400">Tracks Pass-the-Hash and unauthorized remote service installations across fleet.</p>
                    <div className="mt-3 text-[10px] font-mono text-emerald-400 bg-emerald-500/10 p-1.5 rounded">Detection Status: Active</div>
                  </div>
                  <div className="p-4 rounded-xl bg-slate-900/50 border border-cyan-500/30">
                    <div className="text-xs font-mono text-cyan-400 font-semibold mb-1">TA0011: COMMAND &amp; CONTROL</div>
                    <h3 className="font-bold text-white text-sm mb-2">T1071.001: Web Protocols (C2)</h3>
                    <p className="text-xs text-slate-400">Deep packet heuristic matching for Cobalt Strike malleable C2 profiles &amp; Slivers.</p>
                    <div className="mt-3 text-[10px] font-mono text-emerald-400 bg-emerald-500/10 p-1.5 rounded">Detection Status: Active</div>
                  </div>
                </div>
              )}

              {activeTab === 'graph' && (
                <div className="p-6 rounded-xl bg-slate-900/40 border border-slate-800 text-center font-mono">
                  <div className="flex flex-col md:flex-row items-center justify-center gap-4 py-8">
                    <div className="p-4 rounded-xl bg-slate-800/90 border border-slate-700 text-xs w-48">
                      <div className="text-slate-400 text-[10px]">INGRESS POINT</div>
                      <div className="font-bold text-white mt-1">Phishing Attachment</div>
                      <div className="text-amber-400 text-[10px] mt-1">invoice_v8.pdf.exe</div>
                    </div>
                    <ArrowRight className="w-5 h-5 text-cyan-400 hidden md:block" />
                    <div className="p-4 rounded-xl bg-slate-800/90 border border-slate-700 text-xs w-48">
                      <div className="text-slate-400 text-[10px]">PROCESS INJECTION</div>
                      <div className="font-bold text-white mt-1">rundll32.exe (T1055)</div>
                      <div className="text-rose-400 text-[10px] mt-1">Memory Unhooked</div>
                    </div>
                    <ArrowRight className="w-5 h-5 text-cyan-400 hidden md:block" />
                    <div className="p-4 rounded-xl bg-slate-800/90 border border-slate-700 text-xs w-48">
                      <div className="text-slate-400 text-[10px]">OUTBOUND BEACON</div>
                      <div className="font-bold text-white mt-1">194.26.29.112:443</div>
                      <div className="text-rose-400 text-[10px] mt-1">C2 Identified</div>
                    </div>
                    <ArrowRight className="w-5 h-5 text-emerald-400 hidden md:block" />
                    <div className="p-4 rounded-xl bg-emerald-950/60 border border-emerald-500/50 text-xs w-48">
                      <div className="text-emerald-400 text-[10px]">AUTONOMOUS ACTION</div>
                      <div className="font-bold text-white mt-1">Host Isolated</div>
                      <div className="text-emerald-300 text-[10px] mt-1">&lt; 180ms Containment</div>
                    </div>
                  </div>
                  <p className="text-xs text-slate-400 mt-2">Correlated Attack Graph automatically maps blast radius and quarantines active credentials.</p>
                </div>
              )}

              {activeTab === 'honeypot' && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 font-mono text-xs">
                  <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800">
                    <div className="flex items-center justify-between text-slate-400 mb-2">
                      <span className="flex items-center gap-1.5"><Globe className="w-4 h-4 text-cyan-400" /> HONEY-US-EAST</span>
                      <span className="text-emerald-400">ONLINE</span>
                    </div>
                    <div className="text-white font-bold text-sm">SSH / Telnet Emulation Trap</div>
                    <div className="mt-2 text-slate-400 text-[11px]">8,421 Brute-force probes trapped today. Mirai and Reaper signatures extracted.</div>
                  </div>
                  <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800">
                    <div className="flex items-center justify-between text-slate-400 mb-2">
                      <span className="flex items-center gap-1.5"><Globe className="w-4 h-4 text-cyan-400" /> HONEY-EU-FRANKFURT</span>
                      <span className="text-emerald-400">ONLINE</span>
                    </div>
                    <div className="text-white font-bold text-sm">RDP / SMB Decoy Node</div>
                    <div className="mt-2 text-slate-400 text-[11px]">1,290 Kerberos AS-REP roasting captures redirected to sandbox environment.</div>
                  </div>
                  <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800">
                    <div className="flex items-center justify-between text-slate-400 mb-2">
                      <span className="flex items-center gap-1.5"><Globe className="w-4 h-4 text-cyan-400" /> HONEY-APAC-SINGAPORE</span>
                      <span className="text-emerald-400">ONLINE</span>
                    </div>
                    <div className="text-white font-bold text-sm">Kubernetes API Decoy</div>
                    <div className="mt-2 text-slate-400 text-[11px]">Zero-day container breakout scans intercepted and blackholed across cloud edge.</div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* CORE DEFENSE CAPABILITIES (BENTO GRID) */}
        <section id="capabilities" className="py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-xs font-mono font-bold text-cyan-400 uppercase tracking-widest mb-3">Enterprise Defense Matrix</h2>
            <p className="text-3xl sm:text-4xl font-bold font-heading text-white">Engineered for Rapid Incident Containment</p>
            <p className="mt-3 text-slate-400 max-w-2xl mx-auto text-base">
              A complete cyber defense stack built to protect cloud estates, Active Directory, and critical server infrastructure.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Card 1 */}
            <div className="p-8 rounded-2xl bg-slate-900/40 border border-slate-800/80 hover:border-cyan-500/40 transition-all flex flex-col justify-between group">
              <div>
                <div className="w-12 h-12 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center mb-6 text-cyan-400 group-hover:scale-110 transition-transform">
                  <Cpu className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-bold font-heading text-white mb-3">MITRE ATT&amp;CK Correlation</h3>
                <p className="text-sm text-slate-400 leading-relaxed">
                  Automatically correlates disparate system signals against the MITRE framework. Pinpoints adversary tactics from Initial Access to Impact in real time.
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-slate-800 text-xs font-mono text-cyan-400 flex items-center gap-1.5">
                <span>Enterprise Framework v14.1</span>
              </div>
            </div>

            {/* Card 2 */}
            <div className="p-8 rounded-2xl bg-slate-900/40 border border-slate-800/80 hover:border-emerald-500/40 transition-all flex flex-col justify-between group">
              <div>
                <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mb-6 text-emerald-400 group-hover:scale-110 transition-transform">
                  <Zap className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-bold font-heading text-white mb-3">Autonomous Host Containment</h3>
                <p className="text-sm text-slate-400 leading-relaxed">
                  Isolate compromised workstations and cloud containers in under 300ms without disrupting surrounding network operations.
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-slate-800 text-xs font-mono text-emerald-400 flex items-center gap-1.5">
                <span>Sub-Second Response Guarantee</span>
              </div>
            </div>

            {/* Card 3 */}
            <div className="p-8 rounded-2xl bg-slate-900/40 border border-slate-800/80 hover:border-indigo-500/40 transition-all flex flex-col justify-between group">
              <div>
                <div className="w-12 h-12 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center mb-6 text-indigo-400 group-hover:scale-110 transition-transform">
                  <Lock className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-bold font-heading text-white mb-3">Supabase Dynamic RBAC</h3>
                <p className="text-sm text-slate-400 leading-relaxed">
                  Granular role-based security clearances with real-time permission enforcement across Admin, Security Analyst, Tier-1 Triage, and Auditor roles.
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-slate-800 text-xs font-mono text-indigo-400 flex items-center gap-1.5">
                <span>Database-Backed Matrix</span>
              </div>
            </div>

            {/* Card 4 */}
            <div className="p-8 rounded-2xl bg-slate-900/40 border border-slate-800/80 hover:border-purple-500/40 transition-all flex flex-col justify-between group">
              <div>
                <div className="w-12 h-12 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center mb-6 text-purple-400 group-hover:scale-110 transition-transform">
                  <Globe className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-bold font-heading text-white mb-3">3D Threat Globe &amp; Decoys</h3>
                <p className="text-sm text-slate-400 leading-relaxed">
                  Real-time WebGL visualization of worldwide adversary attack vectors targeting your enterprise infrastructure and honeypot traps.
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-slate-800 text-xs font-mono text-purple-400 flex items-center gap-1.5">
                <span>Live Geo-IP Intelligence</span>
              </div>
            </div>

            {/* Card 5 */}
            <div className="p-8 rounded-2xl bg-slate-900/40 border border-slate-800/80 hover:border-amber-500/40 transition-all flex flex-col justify-between group">
              <div>
                <div className="w-12 h-12 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center mb-6 text-amber-400 group-hover:scale-110 transition-transform">
                  <Network className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-bold font-heading text-white mb-3">Interactive Attack Graphs</h3>
                <p className="text-sm text-slate-400 leading-relaxed">
                  Map infection paths, lateral movements, and privilege escalation routes across enterprise active directories and Kubernetes clusters.
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-slate-800 text-xs font-mono text-amber-400 flex items-center gap-1.5">
                <span>Visual Kill-Chain Modeling</span>
              </div>
            </div>

            {/* Card 6 */}
            <div className="p-8 rounded-2xl bg-slate-900/40 border border-slate-800/80 hover:border-cyan-500/40 transition-all flex flex-col justify-between group">
              <div>
                <div className="w-12 h-12 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center mb-6 text-cyan-400 group-hover:scale-110 transition-transform">
                  <Server className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-bold font-heading text-white mb-3">24/7 Security Helpdesk</h3>
                <p className="text-sm text-slate-400 leading-relaxed">
                  Dedicated incident ticketing portal and knowledge base hosted at support.heimdall.bond with real-time operational status updates.
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-slate-800 text-xs font-mono text-cyan-400 flex items-center gap-1.5">
                <span>Live Status &amp; Ticket Tracking</span>
              </div>
            </div>
          </div>
        </section>

        {/* PUBLIC IOC REPUTATION ANALYZER (SEO MAGNET) */}
        <section id="ioc-sandbox" className="py-20 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto">
          <div className="p-8 sm:p-10 rounded-2xl bg-gradient-to-b from-slate-900/90 to-slate-950/90 border border-cyan-500/30 shadow-[0_0_40px_rgba(6,182,212,0.1)]">
            <div className="text-center mb-8">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-950/80 border border-cyan-500/30 text-xs font-mono text-cyan-400 mb-3">
                <Search className="w-3.5 h-3.5" />
                FREE THREAT INTELLIGENCE ANALYZER
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold font-heading text-white">Instant IOC Threat Inspection</h2>
              <p className="text-sm text-slate-400 mt-2">Test an IP, domain, or malicious binary hash against Heimdall threat correlation intelligence.</p>
            </div>

            <form onSubmit={handleIocSearch} className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Terminal className="w-5 h-5 text-slate-500 absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={iocInput}
                  onChange={(e) => setIocInput(e.target.value)}
                  placeholder="Enter IP (e.g. 194.26.29.112), domain, or file hash..."
                  className="w-full pl-12 pr-4 py-3.5 rounded-xl bg-slate-950 border border-slate-700/80 focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400 text-slate-200 placeholder-slate-500 text-sm font-mono outline-none transition-all"
                />
              </div>
              <button
                type="submit"
                disabled={isScanning}
                className="px-6 py-3.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-sm transition-all flex items-center justify-center gap-2 shadow-[0_0_15px_rgba(6,182,212,0.3)] disabled:opacity-50"
              >
                {isScanning ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Correlating...</span>
                  </>
                ) : (
                  <>
                    <Search className="w-4 h-4" />
                    <span>Analyze Threat</span>
                  </>
                )}
              </button>
            </form>

            {/* Quick sample chips */}
            <div className="flex flex-wrap items-center gap-2 mt-4 text-xs font-mono text-slate-400">
              <span className="text-slate-500">Quick Test IOCs:</span>
              <button
                type="button"
                onClick={() => { setIocInput('194.26.29.112'); setIocResult(PRELOADED_IOCS['194.26.29.112']); }}
                className="px-2.5 py-1 rounded-md bg-slate-800/80 hover:bg-slate-700 border border-slate-700 text-slate-300 transition-colors"
              >
                194.26.29.112 (Cobalt Strike)
              </button>
              <button
                type="button"
                onClick={() => { setIocInput('45.142.122.9'); setIocResult(PRELOADED_IOCS['45.142.122.9']); }}
                className="px-2.5 py-1 rounded-md bg-slate-800/80 hover:bg-slate-700 border border-slate-700 text-slate-300 transition-colors"
              >
                45.142.122.9 (Mirai Scanner)
              </button>
              <button
                type="button"
                onClick={() => { setIocInput('powershell_download.exe'); setIocResult(PRELOADED_IOCS['powershell_download.exe']); }}
                className="px-2.5 py-1 rounded-md bg-slate-800/80 hover:bg-slate-700 border border-slate-700 text-slate-300 transition-colors"
              >
                powershell_download.exe (Dropper)
              </button>
            </div>

            {/* Result Display */}
            {iocResult && (
              <div className="mt-6 p-5 rounded-xl bg-slate-950/80 border border-slate-800 font-mono text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse" />
                    <span className="font-bold text-white text-sm">{iocResult.verdict}</span>
                  </div>
                  <div className="text-rose-400 font-bold">Threat Severity: {iocResult.score} / 100</div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-4 text-slate-300">
                  <div>
                    <span className="text-slate-500 block text-[10px] uppercase">Threat Family</span>
                    <span className="font-semibold text-slate-200">{iocResult.family}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[10px] uppercase">MITRE Mapping</span>
                    <span className="font-semibold text-amber-300">{iocResult.mitre}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[10px] uppercase">Origin Jurisdiction</span>
                    <span className="font-semibold text-cyan-300">{iocResult.country}</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* ENTERPRISE FAQ SECTION (STRUCTURED FOR SEARCH ENGINES) */}
        <section className="py-20 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-xs font-mono font-bold text-cyan-400 uppercase tracking-widest mb-3">Frequently Asked Questions</h2>
            <p className="text-3xl font-bold font-heading text-white">Security &amp; Deployment FAQ</p>
          </div>

          <div className="space-y-4">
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
                className="rounded-xl bg-slate-900/40 border border-slate-800/80 overflow-hidden transition-colors"
              >
                <button
                  type="button"
                  onClick={() => setExpandedFaq(expandedFaq === index ? null : index)}
                  className="w-full p-5 text-left flex items-center justify-between text-base font-semibold text-white hover:text-cyan-400 transition-colors"
                >
                  <span>{faq.q}</span>
                  <ChevronDown
                    className={`w-5 h-5 text-slate-400 transition-transform ${
                      expandedFaq === index ? 'rotate-180 text-cyan-400' : ''
                    }`}
                  />
                </button>
                {expandedFaq === index && (
                  <div className="px-5 pb-5 text-sm text-slate-400 leading-relaxed border-t border-slate-800/60 pt-4">
                    {faq.a}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* BOTTOM CALL TO ACTION */}
        <section className="py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto text-center">
          <div className="p-12 rounded-3xl bg-gradient-to-b from-slate-900/80 to-slate-950 border border-cyan-500/30 relative overflow-hidden">
            <div className="absolute inset-0 bg-cyan-500/5 blur-3xl -z-10" />
            <h2 className="text-3xl sm:text-5xl font-extrabold font-heading text-white">
              Ready to Upgrade Your Enterprise Defense?
            </h2>
            <p className="mt-4 text-base sm:text-lg text-slate-400 max-w-2xl mx-auto">
              Access the live Heimdall SOC console, configure autonomous isolation playbooks, and secure your enterprise assets.
            </p>
            <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link
                to="/login"
                className="px-8 py-4 rounded-xl bg-gradient-to-r from-cyan-500 to-emerald-500 text-slate-950 font-bold text-base hover:from-cyan-400 hover:to-emerald-400 shadow-[0_0_25px_rgba(6,182,212,0.3)] transition-all"
              >
                Launch SOC Console
              </Link>
              <a
                href="https://support.heimdall.bond"
                target="_blank"
                rel="noreferrer"
                className="px-8 py-4 rounded-xl bg-slate-900 border border-slate-700 text-slate-300 font-semibold text-base hover:text-white hover:border-slate-500 transition-all flex items-center gap-2"
              >
                <span>Visit Helpdesk Portal</span>
                <ExternalLink className="w-4 h-4 text-slate-400" />
              </a>
            </div>
          </div>
        </section>
      </main>

      {/* FOOTER */}
      <footer className="border-t border-slate-800/80 bg-slate-950/80 text-slate-400 text-xs font-mono py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <Shield className="w-5 h-5 text-cyan-400" />
            <span className="font-bold text-white text-sm">HEIMDALL DEFENSE</span>
            <span className="text-slate-600">|</span>
            <span>Enterprise Cyber Defense Platform</span>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-slate-400">
            <a href="https://support.heimdall.bond" className="hover:text-cyan-400 transition-colors">Helpdesk Portal</a>
            <Link to="/sitemap.xml" className="hover:text-cyan-400 transition-colors">Sitemap</Link>
            <Link to="/robots.txt" className="hover:text-cyan-400 transition-colors">Robots.txt</Link>
            <a href="https://api.heimdall.bond/api/health" target="_blank" rel="noreferrer" className="hover:text-cyan-400 transition-colors flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block" />
              API Status
            </a>
            <a href="https://github.com/Vinit080/Heimdall" target="_blank" rel="noreferrer" className="hover:text-cyan-400 transition-colors">
              GitHub
            </a>
          </div>

          <div className="text-slate-500">
            &copy; 2026 Heimdall Cyber Defense. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}
