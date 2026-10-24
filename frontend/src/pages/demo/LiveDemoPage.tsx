import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Shield,
  AlertTriangle,
  CheckCircle2,
  ArrowRight,
  Server,
  Zap,
  RefreshCw,
  Flame,
  Radio
} from 'lucide-react';

interface DemoAgent {
  id: string;
  hostname: string;
  ip: string;
  os: string;
  status: 'Online' | 'Under Attack' | 'Isolated';
  activeThreat?: string;
  mitre?: string;
}

const INITIAL_AGENTS: DemoAgent[] = [
  { id: '1', hostname: 'prod-k8s-node-01', ip: '10.240.10.15', os: 'Ubuntu 24.04 LTS', status: 'Online' },
  { id: '2', hostname: 'dc01.corp.internal', ip: '10.240.10.2', os: 'Windows Server 2022', status: 'Online' },
  { id: '3', hostname: 'ws-finance-sec04', ip: '10.240.12.88', os: 'Windows 11 Enterprise', status: 'Under Attack', activeThreat: 'Cobalt Strike DLL Injection', mitre: 'T1055.001' },
  { id: '4', hostname: 'api-gateway-edge', ip: '172.16.0.4', os: 'Alpine Linux', status: 'Online' },
];

export default function LiveDemoPage() {
  const [agents, setAgents] = useState<DemoAgent[]>(INITIAL_AGENTS);
  const [activeTab, setActiveTab] = useState<'fleet' | 'mitre' | 'terminal'>('fleet');
  const [simulating, setSimulating] = useState(false);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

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

  const handleIsolate = (agentId: string) => {
    setAgents((prev) =>
      prev.map((a) => (a.id === agentId ? { ...a, status: 'Isolated', activeThreat: undefined } : a))
    );
    setActionSuccess(`Host quarantined successfully in 164ms. Outbound C2 traffic blackholed.`);
    setTimeout(() => setActionSuccess(null), 4000);
  };

  const handleSimulateAttack = () => {
    setSimulating(true);
    setTimeout(() => {
      setAgents((prev) =>
        prev.map((a) =>
          a.id === '1'
            ? { ...a, status: 'Under Attack', activeThreat: 'Unauthorized Container Breakout (T1611)', mitre: 'T1611' }
            : a
        )
      );
      setSimulating(false);
      setActionSuccess('Adversary attack simulated on prod-k8s-node-01! Execute quarantine below.');
      setTimeout(() => setActionSuccess(null), 4000);
    }, 1200);
  };

  const handleReset = () => {
    setAgents(INITIAL_AGENTS);
    setActionSuccess('Demo environment state refreshed.');
    setTimeout(() => setActionSuccess(null), 3000);
  };

  return (
    <div className="min-h-screen bg-grid-hairline bg-background text-foreground dark selection:bg-white selection:text-black font-sans antialiased flex flex-col">
      {/* Top Demo Banner */}
      <div className="bg-secondary/80 border-b border-border/80 px-4 py-2 text-xs font-mono flex flex-wrap items-center justify-between gap-3 text-muted-foreground uppercase tracking-wider">
        <div className="flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
          <span className="font-bold text-foreground">EVALUATION SANDBOX:</span>
          <span>Interactive Live SOC Defense Simulator. Test-drive autonomous isolation in real time.</span>
        </div>
        <div className="flex items-center gap-3">
          <Link
            to="/login"
            className="text-[11px] font-bold text-foreground hover:underline flex items-center gap-1"
          >
            <span>Launch Production Console</span>
            <ArrowRight className="w-3 h-3" />
          </Link>
        </div>
      </div>

      {/* Demo Nav */}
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
                  SANDBOX
                </span>
              </div>
              <p className="text-[9px] font-mono tracking-widest text-muted-foreground uppercase leading-none">
                EVALUATION TRIAL // SOC SIMULATOR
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
            <span className="text-foreground dark:text-slate-200 font-semibold">SANDBOX TELEMETRY: ACTIVE</span>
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
          <button
            onClick={handleReset}
            className="h-8 px-3 rounded-sm bg-secondary hover:bg-secondary/80 text-foreground text-xs font-mono uppercase tracking-wider flex items-center gap-1.5 border border-border/80 transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
          <button
            onClick={handleSimulateAttack}
            disabled={simulating}
            className="h-8 px-3 rounded-sm bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/40 text-xs font-mono font-bold uppercase tracking-wider flex items-center gap-1.5 transition-all disabled:opacity-50"
          >
            <Flame className="w-3.5 h-3.5 text-rose-400" />
            <span>{simulating ? 'Injecting...' : 'Simulate Attack'}</span>
          </button>
          <Link
            to="/login"
            className="h-8 px-3.5 text-xs font-mono font-semibold tracking-wider uppercase bg-white text-black hover:bg-slate-200 rounded-sm shadow-sm transition-all flex items-center gap-1.5"
          >
            <span>CONSOLE</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full space-y-6">
        {/* Toast / Notification */}
        {actionSuccess && (
          <div className="p-3.5 rounded-sm bg-emerald-950/80 border border-emerald-500/50 text-emerald-300 text-xs font-mono flex items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
            <span>{actionSuccess}</span>
          </div>
        )}

        {/* Top Fleet Status KPI Strip */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="p-4 rounded-sm bg-card border border-border/80">
            <span className="text-[10px] font-mono text-muted-foreground uppercase tracking-widest">Monitored Fleet Nodes</span>
            <div className="text-xl font-bold font-mono text-foreground mt-1">4 Nodes</div>
          </div>
          <div className="p-4 rounded-sm bg-card border border-border/80">
            <span className="text-[10px] font-mono text-muted-foreground uppercase tracking-widest">Under Attack / Tripped</span>
            <div className="text-xl font-bold font-mono text-rose-400 mt-1">
              {agents.filter((a) => a.status === 'Under Attack').length} Active
            </div>
          </div>
          <div className="p-4 rounded-sm bg-card border border-border/80">
            <span className="text-[10px] font-mono text-muted-foreground uppercase tracking-widest">Quarantined / Isolated</span>
            <div className="text-xl font-bold font-mono text-foreground mt-1">
              {agents.filter((a) => a.status === 'Isolated').length} Hosts
            </div>
          </div>
          <div className="p-4 rounded-sm bg-card border border-border/80">
            <span className="text-[10px] font-mono text-muted-foreground uppercase tracking-widest">Avg Response Time</span>
            <div className="text-xl font-bold font-mono text-emerald-400 mt-1">164 ms</div>
          </div>
        </div>

        {/* Interactive Workspace Navigation Tabs */}
        <div className="flex items-center gap-2 border-b border-border/80 pb-2 font-mono text-xs uppercase tracking-wider">
          <button
            onClick={() => setActiveTab('fleet')}
            className={`px-3.5 py-1.5 rounded-sm transition-all ${
              activeTab === 'fleet'
                ? 'bg-foreground text-background font-bold shadow-sm'
                : 'border border-border/80 bg-secondary/30 text-muted-foreground hover:text-foreground'
            }`}
          >
            1. Fleet Containment Console
          </button>
          <button
            onClick={() => setActiveTab('mitre')}
            className={`px-3.5 py-1.5 rounded-sm transition-all ${
              activeTab === 'mitre'
                ? 'bg-foreground text-background font-bold shadow-sm'
                : 'border border-border/80 bg-secondary/30 text-muted-foreground hover:text-foreground'
            }`}
          >
            2. MITRE Matrix Correlation
          </button>
          <button
            onClick={() => setActiveTab('terminal')}
            className={`px-3.5 py-1.5 rounded-sm transition-all ${
              activeTab === 'terminal'
                ? 'bg-foreground text-background font-bold shadow-sm'
                : 'border border-border/80 bg-secondary/30 text-muted-foreground hover:text-foreground'
            }`}
          >
            3. Live SecOps Sensor Logs
          </button>
        </div>

        {/* Tab 1: Fleet Containment Console */}
        {activeTab === 'fleet' && (
          <div className="rounded-sm bg-card border border-border/80 overflow-hidden shadow-sm">
            <div className="p-4 border-b border-border/80 bg-secondary/20 flex items-center justify-between">
              <div>
                <h2 className="text-xs font-bold text-foreground font-code uppercase tracking-wider">Simulated Enterprise Sensor Fleet</h2>
                <p className="text-xs text-muted-foreground mt-0.5 font-sans">Click &apos;Isolate Host&apos; on any compromised workstation to trigger sub-second network quarantine.</p>
              </div>
              <div className="text-xs font-mono text-emerald-400 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                TELEMETRY: ACTIVE
              </div>
            </div>

            <div className="divide-y divide-border/80 font-mono text-xs">
              {agents.map((agent) => (
                <div
                  key={agent.id}
                  className="p-4 flex flex-wrap items-center justify-between gap-4 hover:bg-secondary/30 transition-colors"
                >
                  <div className="flex items-center gap-3 w-64">
                    <Server className="w-4 h-4 text-muted-foreground" />
                    <div>
                      <div className="font-bold text-foreground text-xs">{agent.hostname}</div>
                      <div className="text-muted-foreground text-[10px]">{agent.ip} | {agent.os || 'Linux Kernel 6.8'}</div>
                    </div>
                  </div>

                  <div className="w-48">
                    {agent.status === 'Under Attack' && (
                      <span className="px-2 py-0.5 rounded-sm bg-rose-500/20 text-rose-300 border border-rose-500/40 text-[10px] font-bold flex items-center gap-1.5 w-max uppercase">
                        <AlertTriangle className="w-3 h-3 text-rose-400" />
                        UNDER ATTACK ({agent.mitre})
                      </span>
                    )}
                    {agent.status === 'Isolated' && (
                      <span className="px-2 py-0.5 rounded-sm bg-secondary text-foreground border border-border/80 text-[10px] font-bold flex items-center gap-1.5 w-max uppercase">
                        <Shield className="w-3 h-3" />
                        ISOLATED &amp; SAFE
                      </span>
                    )}
                    {agent.status === 'Online' && (
                      <span className="px-2 py-0.5 rounded-sm bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 text-[10px] font-bold flex items-center gap-1.5 w-max uppercase">
                        <CheckCircle2 className="w-3 h-3" />
                        NORMAL OPERATION
                      </span>
                    )}
                  </div>

                  <div className="w-64 text-foreground text-[11px]">
                    {agent.activeThreat ? (
                      <span className="text-rose-400 font-semibold">{agent.activeThreat}</span>
                    ) : agent.status === 'Isolated' ? (
                      <span className="text-muted-foreground">Host contained. Network traffic dropped.</span>
                    ) : (
                      <span className="text-muted-foreground">Zero active IOCs detected</span>
                    )}
                  </div>

                  <div>
                    {agent.status === 'Under Attack' ? (
                      <button
                        onClick={() => handleIsolate(agent.id)}
                        className="h-8 px-3.5 rounded-sm bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 shadow-sm transition-all"
                      >
                        <Zap className="w-3.5 h-3.5" />
                        <span>Isolate Host Now</span>
                      </button>
                    ) : agent.status === 'Isolated' ? (
                      <button
                        onClick={() =>
                          setAgents((prev) =>
                            prev.map((a) => (a.id === agent.id ? { ...a, status: 'Online' } : a))
                          )
                        }
                        className="h-8 px-3 rounded-sm bg-secondary hover:bg-secondary/80 text-foreground text-xs uppercase tracking-wider border border-border/80 transition-colors"
                      >
                        Restore Connection
                      </button>
                    ) : (
                      <button
                        onClick={() => handleIsolate(agent.id)}
                        className="h-8 px-3 rounded-sm bg-secondary/40 hover:bg-secondary text-muted-foreground hover:text-foreground text-xs uppercase tracking-wider border border-border/80 transition-colors"
                      >
                        Quarantine Test
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab 2: MITRE Matrix Correlation */}
        {activeTab === 'mitre' && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 font-mono text-xs">
            <div className="p-4 rounded-sm bg-card border border-border/80">
              <div className="text-muted-foreground font-bold mb-1 uppercase tracking-wider text-[10px]">TA0001: INITIAL ACCESS</div>
              <div className="font-semibold text-foreground">T1190: Public Exploit</div>
              <p className="text-muted-foreground mt-2 text-[11px] font-sans">Ingress monitoring on edge reverse proxies.</p>
              <div className="mt-3 text-[10px] text-emerald-400 bg-secondary/50 p-1.5 rounded-sm border border-border/60">Status: Guarded</div>
            </div>
            <div className="p-4 rounded-sm bg-card border border-rose-500/40 bg-rose-950/10">
              <div className="text-rose-400 font-bold mb-1 uppercase tracking-wider text-[10px]">TA0005: DEFENSE EVASION</div>
              <div className="font-semibold text-foreground">T1055: Process Injection</div>
              <p className="text-muted-foreground mt-2 text-[11px] font-sans">Active DLL unhooking detected on ws-finance-sec04.</p>
              <div className="mt-3 text-[10px] text-rose-300 bg-rose-500/20 p-1.5 rounded-sm font-bold">Status: Threat Tripped</div>
            </div>
            <div className="p-4 rounded-sm bg-card border border-border/80">
              <div className="text-muted-foreground font-bold mb-1 uppercase tracking-wider text-[10px]">TA0008: LATERAL MOVEMENT</div>
              <div className="font-semibold text-foreground">T1021: Remote Services</div>
              <p className="text-muted-foreground mt-2 text-[11px] font-sans">SMB and WMI traffic mapped across subnet.</p>
              <div className="mt-3 text-[10px] text-emerald-400 bg-secondary/50 p-1.5 rounded-sm border border-border/60">Status: Guarded</div>
            </div>
            <div className="p-4 rounded-sm bg-card border border-border/80">
              <div className="text-muted-foreground font-bold mb-1 uppercase tracking-wider text-[10px]">TA0011: COMMAND &amp; CONTROL</div>
              <div className="font-semibold text-foreground">T1071: Web Protocol C2</div>
              <p className="text-muted-foreground mt-2 text-[11px] font-sans">Malleable profile matching against known C2 hubs.</p>
              <div className="mt-3 text-[10px] text-emerald-400 bg-secondary/50 p-1.5 rounded-sm border border-border/60">Status: Guarded</div>
            </div>
          </div>
        )}

        {/* Tab 3: Sensor Logs */}
        {activeTab === 'terminal' && (
          <div className="p-4 rounded-sm bg-black/90 border border-border/80 font-mono text-xs text-slate-300 space-y-2">
            <div className="text-muted-foreground border-b border-border/80 pb-2 flex items-center justify-between text-[11px] uppercase tracking-wider">
              <span>LIVE SYSTEM EVENT BUS [STREAM: SENSOR-FLEET-GLOBAL]</span>
              <span className="text-emerald-400">CONNECT: 100%</span>
            </div>
            <div className="text-muted-foreground">[2026-10-25 00:54:12 UTC] Sensor agent v2.4 initialized on dc01.corp.internal</div>
            <div className="text-muted-foreground">[2026-10-25 00:55:01 UTC] Kerberos ticket telemetry synchronized to Supabase DB</div>
            <div className="text-rose-400 font-semibold">[2026-10-25 00:56:45 UTC] ALERT: Suspicious DLL invocation detected on ws-finance-sec04 (PID 4892)</div>
            <div className="text-amber-300">[2026-10-25 00:56:46 UTC] MITRE T1055.001 mapped. Autonomous playbook triggered.</div>
            <div className="text-slate-300">[2026-10-25 00:57:12 UTC] Quarantine packet broadcasted. Network socket closed.</div>
          </div>
        )}

        {/* Bottom CTA Card */}
        <div className="p-6 rounded-sm bg-card border border-border/80 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-bold font-code uppercase text-foreground">Ready for Full Autonomous Threat Protection?</h3>
            <p className="text-xs text-muted-foreground mt-1 font-sans">Deploy sensor binaries across your Linux &amp; Windows servers to begin 24/7 monitoring.</p>
          </div>
          <Link
            to="/login"
            className="h-10 px-6 rounded-sm bg-white text-black hover:bg-slate-200 font-mono font-bold text-xs uppercase tracking-wider flex items-center gap-2 shadow-sm transition-all shrink-0"
          >
            <span>Activate Full SOC Account</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </main>
    </div>
  );
}
