import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/services/api';
import { Monitor, Cpu, Activity, Lock, Unlock, Network, Server, HardDrive, Terminal } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface Agent {
  id: string;
  hostname: string;
  ip: string;
  os: string;
  status: 'Online' | 'Offline' | 'Isolated';
  last_seen: string;
  alerts: number;
  cpu?: number;
  ram?: number;
  disk?: number;
}

export default function FleetManager() {
  const queryClient = useQueryClient();
  const [selectedAgentId, setSelectedAgentId] = useState<string | null>(null);

  const { data: agents = [] } = useQuery<Agent[]>({
    queryKey: ['agents'],
    queryFn: async () => {
      const res = await api.get('/edr/agents');
      return res.data;
    },
    refetchInterval: 5000,
  });

  const selectedAgent = agents.find(a => a.id === selectedAgentId) || null;

  const toggleIsolationMutation = useMutation({
    mutationFn: async (id: string) => {
      await api.post(`/edr/agents/${id}/isolate`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['agents'] });
    }
  });

  const toggleIsolation = (id: string) => {
    toggleIsolationMutation.mutate(id);
  };

  const onlineCount = agents.filter(a => a.status === 'Online').length;
  const isolatedCount = agents.filter(a => a.status === 'Isolated').length;


  return (
    <div className="space-y-6 max-w-7xl mx-auto animate-in fade-in duration-300">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 border-b border-border/60 pb-5">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[10px] font-code font-bold uppercase tracking-widest text-primary px-1.5 py-0.5 bg-primary/10 border border-primary/20 rounded">
              SECTOR 05 // ENDPOINTS
            </span>
            <span className="text-[11px] font-code text-muted-foreground uppercase tracking-widest">
              HEIMDALL SENTINEL EDR
            </span>
          </div>
          <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight font-heading text-foreground uppercase">
            Fleet Node Command
          </h2>
          <p className="text-muted-foreground text-xs font-mono mt-1">
            Real-time host inspection, kernel-level telemetry streaming, and automated quarantine containment.
          </p>
        </div>

        {/* Telemetry Stats */}
        <div className="flex items-center gap-3">
          <div className="tactical-corner glass-panel px-3.5 py-2 flex items-center gap-3 border-border/80">
            <div>
              <div className="text-[9px] font-code uppercase tracking-widest text-muted-foreground">Fleet Size</div>
              <div className="text-base font-bold font-code text-foreground">{agents.length} Nodes</div>
            </div>
            <Server className="w-4 h-4 text-muted-foreground/60" />
          </div>

          <div className="tactical-corner glass-panel px-3.5 py-2 flex items-center gap-3 border-emerald-500/30">
            <div>
              <div className="text-[9px] font-code uppercase tracking-widest text-emerald-500/80">Online</div>
              <div className="text-base font-bold font-code text-emerald-600 dark:text-emerald-400">{onlineCount}</div>
            </div>
            <Activity className="w-4 h-4 text-emerald-500/80" />
          </div>

          <div className="tactical-corner glass-panel px-3.5 py-2 flex items-center gap-3 border-red-500/30">
            <div>
              <div className="text-[9px] font-code uppercase tracking-widest text-red-500/80">Quarantine</div>
              <div className="text-base font-bold font-code text-red-600 dark:text-red-400">{isolatedCount}</div>
            </div>
            <Lock className="w-4 h-4 text-red-500/80" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Fleet Table */}
        <div className="lg:col-span-2 tactical-corner glass-panel border border-border/80 overflow-hidden flex flex-col">
          <div className="p-3.5 border-b border-border/60 bg-secondary/30 dark:bg-secondary/15 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
              <h3 className="text-xs font-code uppercase tracking-widest font-semibold text-foreground">
                Managed Host Roster
              </h3>
            </div>
            <span className="text-[11px] font-code text-muted-foreground">
              Auto-poll // 5000ms
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-secondary/20 dark:bg-secondary/10 border-b border-border/60 text-[11px] uppercase tracking-widest text-muted-foreground font-code">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Node Hostname</th>
                  <th className="px-4 py-2.5 font-medium">IP Address</th>
                  <th className="px-4 py-2.5 font-medium">Platform OS</th>
                  <th className="px-4 py-2.5 font-medium">State</th>
                  <th className="px-4 py-2.5 font-medium text-right">Containment</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40 font-mono text-xs">
                {agents.map(agent => {
                  const isSelected = selectedAgent?.id === agent.id;
                  return (
                    <tr 
                      key={agent.id} 
                      className={`hover:bg-secondary/30 dark:hover:bg-secondary/15 transition-colors cursor-pointer ${
                        isSelected 
                          ? 'bg-primary/10 border-l-4 border-l-primary' 
                          : 'border-l-4 border-l-transparent'
                      }`}
                      onClick={() => setSelectedAgentId(agent.id)}
                    >
                      <td className="px-4 py-3 font-medium flex items-center gap-2 text-foreground">
                        <Monitor className="w-3.5 h-3.5 text-muted-foreground" />
                        <span className="font-semibold">{agent.hostname}</span>
                        {agent.alerts > 0 && (
                          <span className="bg-red-500/20 text-red-600 dark:text-red-400 border border-red-500/30 text-[10px] px-1.5 py-0.2 rounded font-code font-bold">
                            {agent.alerts} ALERTS
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{agent.ip}</td>
                      <td className="px-4 py-3 text-foreground/80">{agent.os}</td>
                      <td className="px-4 py-3">
                        {agent.status === 'Online' && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-code font-bold uppercase tracking-wider bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                            ONLINE
                          </span>
                        )}
                        {agent.status === 'Offline' && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-code font-medium uppercase tracking-wider bg-slate-500/10 text-slate-600 dark:text-slate-400 border border-slate-500/30">
                            <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
                            OFFLINE
                          </span>
                        )}
                        {agent.status === 'Isolated' && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-code font-bold uppercase tracking-wider bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/30">
                            <Lock className="w-2.5 h-2.5" />
                            ISOLATED
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button 
                          variant="outline" 
                          size="sm" 
                          className={`h-7 px-3 text-[10px] font-code uppercase tracking-wider rounded-none ${
                            agent.status === 'Isolated' 
                              ? 'border-emerald-500/40 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10' 
                              : 'border-red-500/40 text-red-600 dark:text-red-400 hover:bg-red-500/10'
                          }`}
                          onClick={(e) => { e.stopPropagation(); toggleIsolation(agent.id); }}
                        >
                          {agent.status === 'Isolated' ? 'Restore' : 'Isolate'}
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Node Telemetry & Remote Control Inspector */}
        <div className="tactical-corner glass-panel border border-border/80 p-0 flex flex-col h-[540px]">
          {selectedAgent ? (
            <>
              <div className="p-4 border-b border-border/60 bg-secondary/30 dark:bg-secondary/15 flex items-center gap-3">
                <div className={`w-9 h-9 rounded flex items-center justify-center ${
                  selectedAgent.status === 'Isolated' 
                    ? 'bg-red-500/15 text-red-600 dark:text-red-400 border border-red-500/30' 
                    : 'bg-primary/15 text-primary border border-primary/30'
                }`}>
                  {selectedAgent.status === 'Isolated' ? <Lock className="w-4 h-4" /> : <Monitor className="w-4 h-4" />}
                </div>
                <div>
                  <h3 className="font-bold text-sm font-code text-foreground uppercase">{selectedAgent.hostname}</h3>
                  <div className="text-[10px] text-muted-foreground font-code">{selectedAgent.id}</div>
                </div>
              </div>

              <div className="p-4 space-y-5 overflow-y-auto flex-1 scrollbar-thin">
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-secondary/20 dark:bg-secondary/10 p-2.5 border border-border/40">
                    <div className="text-[9px] uppercase tracking-widest text-muted-foreground font-code">Assigned IP</div>
                    <div className="font-mono text-xs font-semibold mt-0.5 text-foreground">{selectedAgent.ip}</div>
                  </div>
                  <div className="bg-secondary/20 dark:bg-secondary/10 p-2.5 border border-border/40">
                    <div className="text-[9px] uppercase tracking-widest text-muted-foreground font-code">Kernel OS</div>
                    <div className="font-mono text-xs font-semibold mt-0.5 text-foreground truncate">{selectedAgent.os}</div>
                  </div>
                  <div className="bg-secondary/20 dark:bg-secondary/10 p-2.5 border border-border/40">
                    <div className="text-[9px] uppercase tracking-widest text-muted-foreground font-code">Sentinel Version</div>
                    <div className="font-mono text-xs font-semibold mt-0.5 text-foreground">v3.2.0-core</div>
                  </div>
                  <div className="bg-secondary/20 dark:bg-secondary/10 p-2.5 border border-border/40">
                    <div className="text-[9px] uppercase tracking-widest text-muted-foreground font-code">Heartbeat Sync</div>
                    <div className="font-mono text-[11px] font-semibold mt-0.5 text-foreground truncate">
                      {new Date(selectedAgent.last_seen).toLocaleTimeString()}
                    </div>
                  </div>
                </div>

                <div className="border-t border-border/40 pt-4">
                  <h4 className="text-[10px] uppercase tracking-widest font-code text-muted-foreground mb-3 flex items-center gap-1.5">
                    <Activity className="w-3 h-3 text-primary" /> Live Performance Telemetry
                  </h4>
                  {selectedAgent.status === 'Offline' ? (
                    <div className="text-xs text-muted-foreground text-center py-4 bg-secondary/10 border border-dashed border-border/60 font-code">
                      HOST OFFLINE // NO TELEMETRY STREAM
                    </div>
                  ) : (
                    <div className="space-y-3 font-code text-xs">
                      <div>
                        <div className="flex justify-between mb-1">
                          <span className="text-muted-foreground flex items-center gap-1 text-[11px]">
                            <Cpu className="w-3 h-3 text-primary"/> CPU Allocation
                          </span>
                          <span className="text-foreground font-bold">{selectedAgent.cpu || 0}%</span>
                        </div>
                        <div className="h-1.5 w-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                          <div className="h-full bg-primary" style={{ width: `${selectedAgent.cpu || 0}%` }} />
                        </div>
                      </div>
                      
                      <div>
                        <div className="flex justify-between mb-1">
                          <span className="text-muted-foreground flex items-center gap-1 text-[11px]">
                            <Activity className="w-3 h-3 text-sky-500"/> RAM Memory
                          </span>
                          <span className="text-foreground font-bold">{selectedAgent.ram || 0}%</span>
                        </div>
                        <div className="h-1.5 w-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                          <div className="h-full bg-sky-500" style={{ width: `${selectedAgent.ram || 0}%` }} />
                        </div>
                      </div>

                      <div>
                        <div className="flex justify-between mb-1">
                          <span className="text-muted-foreground flex items-center gap-1 text-[11px]">
                            <HardDrive className="w-3 h-3 text-emerald-500"/> Storage Volume
                          </span>
                          <span className="text-foreground font-bold">{selectedAgent.disk || 0}%</span>
                        </div>
                        <div className="h-1.5 w-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                          <div className="h-full bg-emerald-500" style={{ width: `${selectedAgent.disk || 0}%` }} />
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <div className="border-t border-border/40 pt-4">
                  <h4 className="text-[10px] uppercase tracking-widest font-code text-muted-foreground mb-3 flex items-center gap-1.5">
                    <Terminal className="w-3 h-3 text-primary" /> Remote Triage Actions
                  </h4>
                  <div className="grid grid-cols-2 gap-2">
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="font-code text-[10px] uppercase tracking-widest rounded-none h-8 border-border/80" 
                      disabled={selectedAgent.status === 'Offline'}
                    >
                      <Network className="w-3 h-3 mr-1.5 text-primary" /> Memory Dump
                    </Button>
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="font-code text-[10px] uppercase tracking-widest rounded-none h-8 border-border/80" 
                      disabled={selectedAgent.status === 'Offline'}
                    >
                      <Activity className="w-3 h-3 mr-1.5 text-primary" /> Osquery Poll
                    </Button>
                    <Button 
                      variant="outline" 
                      className={`col-span-2 font-code text-[10px] uppercase tracking-widest rounded-none h-9 mt-1 ${
                        selectedAgent.status === 'Isolated' 
                          ? 'border-emerald-500/50 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10' 
                          : 'border-red-500/50 text-red-600 dark:text-red-400 hover:bg-red-500/10'
                      }`}
                      onClick={() => toggleIsolation(selectedAgent.id)}
                    >
                      {selectedAgent.status === 'Isolated' ? (
                        <><Unlock className="w-3.5 h-3.5 mr-1.5" /> Reconnect Host to Enterprise Mesh</>
                      ) : (
                        <><Lock className="w-3.5 h-3.5 mr-1.5" /> Sever Network Connections (Quarantine)</>
                      )}
                    </Button>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground p-6 text-center">
              <Monitor className="w-10 h-10 mb-3 opacity-30 text-primary" />
              <p className="font-code text-xs uppercase tracking-wider">Select a node from the fleet roster to inspect telemetry & execute containment.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

