import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Shield,
  AlertTriangle,
  CheckCircle2,
  ArrowRight,
  Server,
  Zap,
  RefreshCw,
  Flame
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
    <div className="min-h-screen bg-[#030712] text-slate-100 flex flex-col font-sans selection:bg-cyan-500/30 selection:text-cyan-200">
      {/* Top Demo Banner */}
      <div className="bg-gradient-to-r from-cyan-950 via-slate-900 to-emerald-950 border-b border-cyan-500/30 px-4 py-2.5 text-xs font-mono flex flex-wrap items-center justify-between gap-3 text-cyan-300">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
          <span className="font-bold text-white uppercase tracking-wider">EVALUATION SANDBOX:</span>
          <span>Interactive Live SOC Defense Simulator. Test-drive autonomous isolation in real time.</span>
        </div>
        <div className="flex items-center gap-3">
          <Link
            to="/login"
            className="px-3 py-1 rounded bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold transition-all text-xs flex items-center gap-1.5"
          >
            <span>Launch Production Console</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* Demo Nav */}
      <header className="h-16 border-b border-slate-800/80 bg-slate-950/80 px-4 sm:px-8 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center p-1.5">
              <Shield className="w-5 h-5 text-cyan-400" />
            </div>
            <span className="font-bold text-base tracking-tight font-heading text-white">HEIMDALL DEMO</span>
          </Link>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-400 border border-slate-700">
            READ-ONLY TRIAL
          </span>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleReset}
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-mono flex items-center gap-1.5 border border-slate-700 transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Reset Trial</span>
          </button>
          <button
            onClick={handleSimulateAttack}
            disabled={simulating}
            className="px-4 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/40 text-xs font-mono font-bold flex items-center gap-1.5 transition-all shadow-[0_0_15px_rgba(244,63,94,0.2)] disabled:opacity-50"
          >
            <Flame className="w-3.5 h-3.5 text-rose-400" />
            <span>{simulating ? 'Injecting Threat...' : 'Simulate Live Attack'}</span>
          </button>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full space-y-6">
        {/* Toast / Notification */}
        {actionSuccess && (
          <div className="p-4 rounded-xl bg-emerald-950/80 border border-emerald-500/50 text-emerald-300 text-xs font-mono flex items-center gap-2.5 animate-fadeIn">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
            <span>{actionSuccess}</span>
          </div>
        )}

        {/* Top Fleet Status KPI Strip */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800">
            <span className="text-[10px] font-mono text-slate-400 uppercase">Monitored Fleet Nodes</span>
            <div className="text-2xl font-bold font-mono text-white mt-1">4 Nodes</div>
          </div>
          <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800">
            <span className="text-[10px] font-mono text-slate-400 uppercase">Under Attack / Tripped</span>
            <div className="text-2xl font-bold font-mono text-rose-400 mt-1">
              {agents.filter((a) => a.status === 'Under Attack').length} Active
            </div>
          </div>
          <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800">
            <span className="text-[10px] font-mono text-slate-400 uppercase">Quarantined / Isolated</span>
            <div className="text-2xl font-bold font-mono text-cyan-400 mt-1">
              {agents.filter((a) => a.status === 'Isolated').length} Hosts
            </div>
          </div>
          <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800">
            <span className="text-[10px] font-mono text-slate-400 uppercase">Avg Response Time</span>
            <div className="text-2xl font-bold font-mono text-emerald-400 mt-1">164 ms</div>
          </div>
        </div>

        {/* Interactive Workspace Navigation Tabs */}
        <div className="flex items-center gap-2 border-b border-slate-800 pb-2">
          <button
            onClick={() => setActiveTab('fleet')}
            className={`px-4 py-2 rounded-lg text-xs font-mono font-semibold transition-all ${
              activeTab === 'fleet'
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            1. Fleet Containment Console
          </button>
          <button
            onClick={() => setActiveTab('mitre')}
            className={`px-4 py-2 rounded-lg text-xs font-mono font-semibold transition-all ${
              activeTab === 'mitre'
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            2. MITRE Matrix Correlation
          </button>
          <button
            onClick={() => setActiveTab('terminal')}
            className={`px-4 py-2 rounded-lg text-xs font-mono font-semibold transition-all ${
              activeTab === 'terminal'
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            3. Live SecOps Sensor Logs
          </button>
        </div>

        {/* Tab 1: Fleet Containment Console */}
        {activeTab === 'fleet' && (
          <div className="rounded-xl bg-slate-900/60 border border-slate-800 overflow-hidden">
            <div className="p-4 border-b border-slate-800 bg-slate-950/60 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-white font-mono">Simulated Enterprise Sensor Fleet</h2>
                <p className="text-xs text-slate-400 mt-0.5">Click &apos;Isolate Host&apos; on any compromised workstation to trigger sub-second network quarantine.</p>
              </div>
              <div className="text-xs font-mono text-emerald-400 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                TELEMETRY: ACTIVE
              </div>
            </div>

            <div className="divide-y divide-slate-800/80 font-mono text-xs">
              {agents.map((agent) => (
                <div
                  key={agent.id}
                  className="p-4 flex flex-wrap items-center justify-between gap-4 hover:bg-slate-850/50 transition-colors"
                >
                  <div className="flex items-center gap-3 w-64">
                    <Server className="w-5 h-5 text-slate-400" />
                    <div>
                      <div className="font-bold text-white text-sm">{agent.hostname}</div>
                      <div className="text-slate-500 text-[11px]">{agent.ip} | {agent.os || 'Linux Kernel 6.8'}</div>
                    </div>
                  </div>

                  <div className="w-48">
                    {agent.status === 'Under Attack' && (
                      <span className="px-2.5 py-1 rounded bg-rose-500/20 text-rose-300 border border-rose-500/40 text-[10px] font-bold flex items-center gap-1.5 w-max">
                        <AlertTriangle className="w-3 h-3 text-rose-400 animate-bounce" />
                        UNDER ATTACK ({agent.mitre})
                      </span>
                    )}
                    {agent.status === 'Isolated' && (
                      <span className="px-2.5 py-1 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 text-[10px] font-bold flex items-center gap-1.5 w-max">
                        <Shield className="w-3 h-3 text-cyan-400" />
                        ISOLATED &amp; SAFE
                      </span>
                    )}
                    {agent.status === 'Online' && (
                      <span className="px-2.5 py-1 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 text-[10px] font-bold flex items-center gap-1.5 w-max">
                        <CheckCircle2 className="w-3 h-3" />
                        NORMAL OPERATION
                      </span>
                    )}
                  </div>

                  <div className="w-64 text-slate-300 text-[11px]">
                    {agent.activeThreat ? (
                      <span className="text-rose-300 font-semibold">{agent.activeThreat}</span>
                    ) : agent.status === 'Isolated' ? (
                      <span className="text-cyan-400">Host contained. Network traffic dropped.</span>
                    ) : (
                      <span className="text-slate-500">Zero active IOCs detected</span>
                    )}
                  </div>

                  <div>
                    {agent.status === 'Under Attack' ? (
                      <button
                        onClick={() => handleIsolate(agent.id)}
                        className="px-4 py-2 rounded-lg bg-rose-500 hover:bg-rose-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 shadow-[0_0_15px_rgba(244,63,94,0.3)] transition-all"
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
                        className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs border border-slate-700 transition-colors"
                      >
                        Restore Connection
                      </button>
                    ) : (
                      <button
                        onClick={() => handleIsolate(agent.id)}
                        className="px-3 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-400 hover:text-slate-200 text-xs border border-slate-700/80 transition-colors"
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
            <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800">
              <div className="text-cyan-400 font-bold mb-1">TA0001: INITIAL ACCESS</div>
              <div className="font-semibold text-white">T1190: Public Exploit</div>
              <p className="text-slate-400 mt-2 text-[11px]">Ingress monitoring on edge reverse proxies.</p>
              <div className="mt-3 text-[10px] text-emerald-400 bg-emerald-500/10 p-1.5 rounded">Status: Guarded</div>
            </div>
            <div className="p-4 rounded-xl bg-slate-900/60 border border-rose-500/40 bg-rose-950/10">
              <div className="text-rose-400 font-bold mb-1">TA0005: DEFENSE EVASION</div>
              <div className="font-semibold text-white">T1055: Process Injection</div>
              <p className="text-slate-400 mt-2 text-[11px]">Active DLL unhooking detected on ws-finance-sec04.</p>
              <div className="mt-3 text-[10px] text-rose-300 bg-rose-500/20 p-1.5 rounded font-bold">Status: Threat Tripped</div>
            </div>
            <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800">
              <div className="text-cyan-400 font-bold mb-1">TA0008: LATERAL MOVEMENT</div>
              <div className="font-semibold text-white">T1021: Remote Services</div>
              <p className="text-slate-400 mt-2 text-[11px]">SMB and WMI traffic mapped across subnet.</p>
              <div className="mt-3 text-[10px] text-emerald-400 bg-emerald-500/10 p-1.5 rounded">Status: Guarded</div>
            </div>
            <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800">
              <div className="text-cyan-400 font-bold mb-1">TA0011: COMMAND &amp; CONTROL</div>
              <div className="font-semibold text-white">T1071: Web Protocol C2</div>
              <p className="text-slate-400 mt-2 text-[11px]">Malleable profile matching against known C2 hubs.</p>
              <div className="mt-3 text-[10px] text-emerald-400 bg-emerald-500/10 p-1.5 rounded">Status: Guarded</div>
            </div>
          </div>
        )}

        {/* Tab 3: Sensor Logs */}
        {activeTab === 'terminal' && (
          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 font-mono text-xs text-slate-300 space-y-2">
            <div className="text-slate-500 border-b border-slate-800 pb-2 flex items-center justify-between">
              <span>LIVE SYSTEM EVENT BUS [STREAM: SENSOR-FLEET-GLOBAL]</span>
              <span className="text-emerald-400">CONNECT: 100%</span>
            </div>
            <div className="text-slate-400">[2026-10-25 00:54:12 UTC] Sensor agent v2.4 initialized on dc01.corp.internal</div>
            <div className="text-slate-400">[2026-10-25 00:55:01 UTC] Kerberos ticket telemetry synchronized to Supabase DB</div>
            <div className="text-rose-400 font-semibold">[2026-10-25 00:56:45 UTC] ALERT: Suspicious DLL invocation detected on ws-finance-sec04 (PID 4892)</div>
            <div className="text-amber-300">[2026-10-25 00:56:46 UTC] MITRE T1055.001 mapped. Autonomous playbook triggered.</div>
            <div className="text-cyan-400">[2026-10-25 00:57:12 UTC] Quarantine packet broadcasted. Network socket closed.</div>
          </div>
        )}

        {/* Bottom CTA Card */}
        <div className="p-8 rounded-2xl bg-gradient-to-r from-slate-900 to-slate-950 border border-cyan-500/30 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div>
            <h3 className="text-xl font-bold font-heading text-white">Ready for Full Autonomous Threat Protection?</h3>
            <p className="text-xs text-slate-400 mt-1">Deploy sensor binaries across your Linux &amp; Windows servers to begin 24/7 monitoring.</p>
          </div>
          <Link
            to="/login"
            className="px-6 py-3 rounded-xl bg-gradient-to-r from-cyan-500 to-emerald-500 text-slate-950 font-bold text-xs font-mono flex items-center gap-2 shadow-[0_0_20px_rgba(6,182,212,0.3)] transition-all shrink-0"
          >
            <span>Activate Full SOC Account</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </main>
    </div>
  );
}
