import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/services/api';
import { Button } from '@/components/ui/button';
import { Mail, Plus, Trash2, ShieldCheck, Shield, MessageSquare, Key, Link as LinkIcon, Monitor, Server, CheckCircle2 } from 'lucide-react';

interface MailIntegration {
  id: number;
  imap_server: string;
  imap_user: string;
  is_active: boolean;
  created_at: string;
}

export default function Integrations() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<'mail' | 'intel' | 'alerting' | 'edr' | 'siem'>('mail');

  // Mailbox State
  const [server, setServer] = useState('imap.gmail.com');
  const [user, setUser] = useState('');
  const [password, setPassword] = useState('');

  // Intel State
  const [vtKey, setVtKey] = useState('');
  const [otxKey, setOtxKey] = useState('');
  
  // Alerting State
  const [slackUrl, setSlackUrl] = useState('');

  // EDR State
  const [csClientId, setCsClientId] = useState('');
  const [csClientSecret, setCsClientSecret] = useState('');

  // SIEM State
  const [splunkHost, setSplunkHost] = useState('');
  const [splunkToken, setSplunkToken] = useState('');

  const { data: integrations, isLoading } = useQuery<MailIntegration[]>({
    queryKey: ['mailIntegrations'],
    queryFn: async () => {
      const res = await api.get('/integrations/mail');
      return res.data;
    }
  });

  const addMutation = useMutation({
    mutationFn: async () => {
      const res = await api.post('/integrations/mail', { 
        imap_server: server,
        imap_user: user,
        imap_password: password
      });
      return res.data;
    },
    onSuccess: () => {
      setUser('');
      setPassword('');
      queryClient.invalidateQueries({ queryKey: ['mailIntegrations'] });
    }
  });

  const revokeMutation = useMutation({
    mutationFn: async (id: number) => {
      await api.delete(`/integrations/mail/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['mailIntegrations'] });
    }
  });

  const { data: configs } = useQuery<Record<string, any>>({
    queryKey: ['securityConfigs'],
    queryFn: async () => {
      const res = await api.get('/integrations/configs');
      return res.data;
    }
  });

  const [hasLoadedConfigs, setHasLoadedConfigs] = useState(false);
  if (configs && !hasLoadedConfigs) {
    if (configs.intel) {
      if (configs.intel.engine_key) setVtKey(configs.intel.engine_key);
      if (configs.intel.mesh_token) setOtxKey(configs.intel.mesh_token);
    }
    if (configs.alerting) {
      if (configs.alerting.webhook_url) setSlackUrl(configs.alerting.webhook_url);
    }
    if (configs.edr) {
      if (configs.edr.client_id) setCsClientId(configs.edr.client_id);
      if (configs.edr.client_secret) setCsClientSecret(configs.edr.client_secret);
    }
    if (configs.siem) {
      if (configs.siem.host) setSplunkHost(configs.siem.host);
      if (configs.siem.token) setSplunkToken(configs.siem.token);
    }
    setHasLoadedConfigs(true);
  }

  const saveConfigMutation = useMutation({
    mutationFn: async ({ provider, config }: { provider: string; config: Record<string, any> }) => {
      const res = await api.post('/integrations/configs', { provider, config });
      return res.data;
    },
    onSuccess: (data) => {
      alert(data.message || "Parameters committed to encrypted security vault.");
      queryClient.invalidateQueries({ queryKey: ['securityConfigs'] });
    },
    onError: (err: any) => {
      alert(err.response?.data?.message || err.message || "Failed to commit parameters.");
    }
  });

  const handleSaveIntel = () => {
    saveConfigMutation.mutate({ provider: 'intel', config: { engine_key: vtKey, mesh_token: otxKey } });
  };

  const handleSaveAlerting = () => {
    saveConfigMutation.mutate({ provider: 'alerting', config: { webhook_url: slackUrl } });
  };

  const handleSaveEdr = () => {
    saveConfigMutation.mutate({ provider: 'edr', config: { client_id: csClientId, client_secret: csClientSecret } });
  };

  const handleSaveSiem = () => {
    saveConfigMutation.mutate({ provider: 'siem', config: { host: splunkHost, token: splunkToken } });
  };

  const navItems = [
    { id: 'mail', label: 'Mail Ingestion', icon: Mail, tag: '// 01 MAIL' },
    { id: 'intel', label: 'Threat Feeds', icon: Shield, tag: '// 02 INTEL' },
    { id: 'alerting', label: 'Alerting Mesh', icon: MessageSquare, tag: '// 03 ALERTS' },
    { id: 'edr', label: 'EDR Forwarder', icon: Monitor, tag: '// 04 EDR' },
    { id: 'siem', label: 'SIEM Data Lake', icon: Server, tag: '// 05 SIEM' },
  ] as const;

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in duration-300">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 border-b border-border/60 pb-5">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[10px] font-code font-bold uppercase tracking-widest text-primary px-1.5 py-0.5 bg-primary/10 border border-primary/20 rounded">
              SECTOR 07 // INTERCONNECTS
            </span>
            <span className="text-[11px] font-code text-muted-foreground uppercase tracking-widest">
              ENTERPRISE INTEGRATION HUB
            </span>
          </div>
          <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight font-heading text-foreground uppercase">
            Data Connectors
          </h2>
          <p className="text-muted-foreground text-xs font-mono mt-1">
            Bridge enterprise mail servers, external intel feeds, notification bridges, and SIEM ingestion endpoints.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="tactical-corner glass-panel px-3.5 py-2 flex items-center gap-3 border-border/80">
            <div>
              <div className="text-[9px] font-code uppercase tracking-widest text-muted-foreground">Active Connectors</div>
              <div className="text-base font-bold font-code text-emerald-600 dark:text-emerald-400">
                {(integrations?.length || 0) + 4} ONLINE
              </div>
            </div>
            <CheckCircle2 className="w-4 h-4 text-emerald-500/80" />
          </div>
        </div>
      </div>

      <div className="flex flex-col md:flex-row gap-6">
        {/* Sidebar Navigation */}
        <div className="w-full md:w-64 space-y-1.5 shrink-0">
          <div className="text-[10px] font-code uppercase tracking-widest text-muted-foreground px-3 mb-2 font-bold">
            Subsystems
          </div>
          {navItems.map(item => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 text-left border transition-all text-xs font-code uppercase tracking-wider ${
                  isActive
                    ? 'bg-primary/10 border-primary text-primary font-bold shadow-sm'
                    : 'bg-secondary/20 dark:bg-secondary/10 border-border/50 text-foreground/80 hover:bg-secondary/40 hover:text-foreground'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </div>
                <span className="text-[9px] opacity-60 font-mono">{item.tag.slice(3, 5)}</span>
              </button>
            );
          })}
        </div>

        {/* Main Content Area */}
        <div className="flex-1 min-w-0">
          {activeTab === 'mail' && (
            <div className="space-y-6">
              <div className="tactical-corner glass-panel p-5 border border-border/80">
                <h3 className="text-sm font-code uppercase tracking-widest font-bold text-foreground">
                  Corporate Mailbox Ingestion
                </h3>
                <p className="text-xs text-muted-foreground font-mono mt-1">
                  Connect IMAP abuse mailboxes for automated phishing triage, attachment sandbox detours, and IOC extraction.
                </p>
              </div>

              <div className="grid gap-6 xl:grid-cols-2">
                <div className="tactical-corner glass-panel border border-border/80 p-6 flex flex-col justify-between">
                  <div>
                    <h3 className="text-xs font-code uppercase tracking-widest font-bold text-foreground mb-4 flex items-center gap-2">
                      <Mail className="w-4 h-4 text-primary" /> Provision Ingestion Pipeline
                    </h3>
                    <div className="space-y-4">
                      <div>
                        <label className="text-[10px] uppercase tracking-widest font-code text-muted-foreground mb-1 block font-semibold">
                          IMAP Server Hostname
                        </label>
                        <input
                          type="text"
                          placeholder="imap.gmail.com"
                          className="w-full px-3 py-2 bg-secondary/30 dark:bg-secondary/15 border border-border/80 text-foreground font-mono text-xs focus:outline-none focus:border-primary/80"
                          value={server}
                          onChange={(e) => setServer(e.target.value)}
                        />
                      </div>
                      <div>
                        <label className="text-[10px] uppercase tracking-widest font-code text-muted-foreground mb-1 block font-semibold">
                          Mailbox Account / User
                        </label>
                        <input
                          type="email"
                          placeholder="abuse@organization.corp"
                          className="w-full px-3 py-2 bg-secondary/30 dark:bg-secondary/15 border border-border/80 text-foreground font-mono text-xs focus:outline-none focus:border-primary/80"
                          value={user}
                          onChange={(e) => setUser(e.target.value)}
                        />
                      </div>
                      <div>
                        <label className="text-[10px] uppercase tracking-widest font-code text-muted-foreground mb-1 block font-semibold">
                          Credential Secret / App Passphrase
                        </label>
                        <input
                          type="password"
                          placeholder="••••••••••••••••"
                          className="w-full px-3 py-2 bg-secondary/30 dark:bg-secondary/15 border border-border/80 text-foreground font-mono text-xs focus:outline-none focus:border-primary/80"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                        />
                      </div>
                    </div>
                  </div>
                  <Button 
                    className="w-full cyber-button h-9 font-code uppercase text-xs tracking-wider gap-2 mt-6" 
                    onClick={() => addMutation.mutate()}
                    disabled={addMutation.isPending || !user || !password || !server}
                  >
                    <Plus className="h-3.5 w-3.5" /> Initialize IMAP Uplink
                  </Button>
                </div>

                <div className="tactical-corner glass-panel border border-border/80 p-6 flex flex-col">
                  <div className="flex items-center justify-between mb-4 border-b border-border/40 pb-3">
                    <h3 className="text-xs font-code uppercase tracking-widest font-bold text-foreground">
                      Active Ingestion Monitors
                    </h3>
                    <span className="font-code text-[11px] text-muted-foreground">
                      {integrations?.length || 0} active
                    </span>
                  </div>

                  <div className="flex-1 overflow-y-auto max-h-[380px] space-y-3 pr-1 scrollbar-thin">
                    {isLoading ? (
                      <p className="text-muted-foreground text-xs font-code py-6 text-center">Querying mailbox monitors...</p>
                    ) : integrations?.length === 0 ? (
                      <p className="text-muted-foreground text-xs font-code py-6 text-center">No active mail ingestion connectors configured.</p>
                    ) : (
                      integrations?.map(integ => (
                        <div key={integ.id} className="p-3 bg-secondary/20 dark:bg-secondary/10 border border-border/50">
                          <div className="flex items-center justify-between mb-1">
                            <p className="font-semibold text-xs text-foreground font-heading">{integ.imap_user}</p>
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              className="text-red-500 hover:text-red-600 hover:bg-red-500/10 h-7 w-7"
                              onClick={() => {
                                if (window.confirm('Sever connection to this mailbox monitor?')) {
                                  revokeMutation.mutate(integ.id);
                                }
                              }}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                          <div className="text-[11px] font-mono text-muted-foreground">
                            <span>Host: {integ.imap_server}</span>
                          </div>
                          <div className="mt-2 pt-1.5 border-t border-border/30 flex items-center justify-between text-[10px] font-code">
                            {integ.is_active ? (
                              <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-bold uppercase">
                                <ShieldCheck className="h-3 w-3" /> INGESTION ACTIVE
                              </span>
                            ) : (
                              <span className="text-red-600 dark:text-red-400 font-bold uppercase">SUSPENDED</span>
                            )}
                            <span className="text-muted-foreground">{new Date(integ.created_at).toLocaleDateString()}</span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'intel' && (
            <div className="space-y-6">
              <div className="tactical-corner glass-panel p-5 border border-border/80">
                <h3 className="text-sm font-code uppercase tracking-widest font-bold text-foreground">
                  Adversary Threat Intelligence Routing
                </h3>
                <p className="text-xs text-muted-foreground font-mono mt-1">
                  Connect threat intelligence feeds for automated IOC correlation, malware attribution, and IP reputation lookups.
                </p>
              </div>

              <div className="grid gap-6 md:grid-cols-2">
                <div className="tactical-corner glass-panel border border-border/80 p-6 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-3 mb-2">
                      <div className="w-8 h-8 bg-primary/10 border border-primary/20 flex items-center justify-center text-primary rounded">
                        <Shield className="w-4 h-4" />
                      </div>
                      <h3 className="text-xs font-code uppercase tracking-widest font-bold text-foreground">
                        Heimdall Neural Engine
                      </h3>
                    </div>
                    <p className="text-xs text-muted-foreground font-mono mb-4 mt-2">
                      Enable on-prem machine-learning IOC scoring and binary triage without egressing telemetry to third-parties.
                    </p>
                    <div className="space-y-1.5 mt-4">
                      <label className="text-[10px] uppercase tracking-widest font-code text-muted-foreground font-semibold">
                        Engine Vault Key
                      </label>
                      <input
                        type="password"
                        placeholder="HEIMDALL-NEURAL-XXXX-XXXX"
                        className="w-full px-3 py-2 bg-secondary/30 dark:bg-secondary/15 border border-border/80 text-foreground font-mono text-xs focus:outline-none focus:border-primary/80"
                        value={vtKey}
                        onChange={(e) => setVtKey(e.target.value)}
                      />
                    </div>
                  </div>
                  <Button className="w-full cyber-button h-9 font-code uppercase text-xs tracking-wider gap-2 mt-6" onClick={handleSaveIntel} disabled={saveConfigMutation.isPending}>
                    <Key className="h-3.5 w-3.5" /> {saveConfigMutation.isPending ? 'Committing...' : 'Commit Engine Key'}
                  </Button>
                </div>

                <div className="tactical-corner glass-panel border border-border/80 p-6 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-3 mb-2">
                      <div className="w-8 h-8 bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-600 dark:text-amber-400 rounded">
                        <Shield className="w-4 h-4" />
                      </div>
                      <h3 className="text-xs font-code uppercase tracking-widest font-bold text-foreground">
                        Global Telemetry Mesh
                      </h3>
                    </div>
                    <p className="text-xs text-muted-foreground font-mono mb-4 mt-2">
                      Synchronize peer indicators and zero-day threat pulses directly over the encrypted Heimdall mesh network.
                    </p>
                    <div className="space-y-1.5 mt-4">
                      <label className="text-[10px] uppercase tracking-widest font-code text-muted-foreground font-semibold">
                        Mesh Access Token
                      </label>
                      <input
                        type="password"
                        placeholder="HEIMDALL-MESH-XXXX-XXXX"
                        className="w-full px-3 py-2 bg-secondary/30 dark:bg-secondary/15 border border-border/80 text-foreground font-mono text-xs focus:outline-none focus:border-primary/80"
                        value={otxKey}
                        onChange={(e) => setOtxKey(e.target.value)}
                      />
                    </div>
                  </div>
                  <Button className="w-full cyber-button h-9 font-code uppercase text-xs tracking-wider gap-2 mt-6" onClick={handleSaveIntel} disabled={saveConfigMutation.isPending}>
                    <Key className="h-3.5 w-3.5" /> {saveConfigMutation.isPending ? 'Committing...' : 'Commit Mesh Token'}
                  </Button>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'alerting' && (
            <div className="space-y-6">
              <div className="tactical-corner glass-panel p-5 border border-border/80">
                <h3 className="text-sm font-code uppercase tracking-widest font-bold text-foreground">
                  Real-Time Incident Notifications
                </h3>
                <p className="text-xs text-muted-foreground font-mono mt-1">
                  Forward critical containment actions and IOC triage alerts directly to secured team broadcast channels.
                </p>
              </div>

              <div className="tactical-corner glass-panel border border-border/80 p-6 max-w-xl space-y-4">
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-8 h-8 bg-sky-500/10 border border-sky-500/20 flex items-center justify-center text-sky-600 dark:text-sky-400 rounded">
                    <MessageSquare className="w-4 h-4" />
                  </div>
                  <h3 className="text-xs font-code uppercase tracking-widest font-bold text-foreground">
                    Secured Webhook Relay
                  </h3>
                </div>
                <p className="text-xs text-muted-foreground font-mono">
                  Pipe end-to-end encrypted alert payloads directly to internal chat channels or incident management webhooks.
                </p>
                
                <div className="space-y-1.5 pt-2">
                  <label className="text-[10px] uppercase tracking-widest font-code text-muted-foreground font-semibold">
                    Target Ingress Webhook URL
                  </label>
                  <input
                    type="text"
                    placeholder="https://chat.internal.corp/hooks/secops-triage"
                    className="w-full px-3 py-2 bg-secondary/30 dark:bg-secondary/15 border border-border/80 text-foreground font-mono text-xs focus:outline-none focus:border-primary/80"
                    value={slackUrl}
                    onChange={(e) => setSlackUrl(e.target.value)}
                  />
                </div>
                
                <Button className="w-full cyber-button h-9 font-code uppercase text-xs tracking-wider gap-2 mt-4" onClick={handleSaveAlerting} disabled={saveConfigMutation.isPending}>
                  <LinkIcon className="h-3.5 w-3.5" /> {saveConfigMutation.isPending ? 'Binding...' : 'Bind Relay Channel'}
                </Button>
              </div>
            </div>
          )}

          {activeTab === 'edr' && (
            <div className="space-y-6">
              <div className="tactical-corner glass-panel p-5 border border-border/80">
                <h3 className="text-sm font-code uppercase tracking-widest font-bold text-foreground">
                  Endpoint Detection & Response (EDR) Bridge
                </h3>
                <p className="text-xs text-muted-foreground font-mono mt-1">
                  Interface Heimdall's native telemetry agent with external fleet orchestration daemons.
                </p>
              </div>

              <div className="tactical-corner glass-panel border border-border/80 p-6 max-w-xl space-y-4">
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-8 h-8 bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-600 dark:text-red-400 rounded">
                    <Monitor className="w-4 h-4" />
                  </div>
                  <h3 className="text-xs font-code uppercase tracking-widest font-bold text-foreground">
                    Heimdall Sentinel Daemon
                  </h3>
                </div>
                <p className="text-xs text-muted-foreground font-mono">
                  Manage host quarantine policies, isolate compromised systems, and pull raw event telemetry.
                </p>
                
                <div className="space-y-3 pt-2">
                  <div>
                    <label className="text-[10px] uppercase tracking-widest font-code text-muted-foreground font-semibold">
                      Client ID / Sensor Identifier
                    </label>
                    <input
                      type="text"
                      placeholder="SENTINEL-NODE-001"
                      className="w-full px-3 py-2 bg-secondary/30 dark:bg-secondary/15 border border-border/80 text-foreground font-mono text-xs focus:outline-none focus:border-primary/80 mt-1"
                      value={csClientId}
                      onChange={(e) => setCsClientId(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="text-[10px] uppercase tracking-widest font-code text-muted-foreground font-semibold">
                      Enrollment Secret
                    </label>
                    <input
                      type="password"
                      placeholder="••••••••••••••••"
                      className="w-full px-3 py-2 bg-secondary/30 dark:bg-secondary/15 border border-border/80 text-foreground font-mono text-xs focus:outline-none focus:border-primary/80 mt-1"
                      value={csClientSecret}
                      onChange={(e) => setCsClientSecret(e.target.value)}
                    />
                  </div>
                </div>
                
                <Button className="w-full cyber-button h-9 font-code uppercase text-xs tracking-wider gap-2 mt-4" onClick={handleSaveEdr} disabled={saveConfigMutation.isPending}>
                  <LinkIcon className="h-3.5 w-3.5" /> {saveConfigMutation.isPending ? 'Validating...' : 'Validate Daemon Mesh'}
                </Button>
              </div>
            </div>
          )}

          {activeTab === 'siem' && (
            <div className="space-y-6">
              <div className="tactical-corner glass-panel p-5 border border-border/80">
                <h3 className="text-sm font-code uppercase tracking-widest font-bold text-foreground">
                  Distributed SIEM & Log Lake
                </h3>
                <p className="text-xs text-muted-foreground font-mono mt-1">
                  Forward high-throughput structured event data to enterprise Data Lakes or external Elastic/Splunk instances.
                </p>
              </div>

              <div className="tactical-corner glass-panel border border-border/80 p-6 max-w-xl space-y-4">
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-8 h-8 bg-primary/10 border border-primary/20 flex items-center justify-center text-primary rounded">
                    <Server className="w-4 h-4" />
                  </div>
                  <h3 className="text-xs font-code uppercase tracking-widest font-bold text-foreground">
                    Heimdall Ingestion Data Lake
                  </h3>
                </div>
                <p className="text-xs text-muted-foreground font-mono">
                  Stream JSON lines and normalized CEF alerts directly into your long-term retention data warehouse.
                </p>
                
                <div className="space-y-3 pt-2">
                  <div>
                    <label className="text-[10px] uppercase tracking-widest font-code text-muted-foreground font-semibold">
                      HEC / Lake Ingest Endpoint
                    </label>
                    <input
                      type="text"
                      placeholder="https://lake.internal.corp:8088/services/collector"
                      className="w-full px-3 py-2 bg-secondary/30 dark:bg-secondary/15 border border-border/80 text-foreground font-mono text-xs focus:outline-none focus:border-primary/80 mt-1"
                      value={splunkHost}
                      onChange={(e) => setSplunkHost(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="text-[10px] uppercase tracking-widest font-code text-muted-foreground font-semibold">
                      Ingest Authorization Token
                    </label>
                    <input
                      type="password"
                      placeholder="••••••••••••••••"
                      className="w-full px-3 py-2 bg-secondary/30 dark:bg-secondary/15 border border-border/80 text-foreground font-mono text-xs focus:outline-none focus:border-primary/80 mt-1"
                      value={splunkToken}
                      onChange={(e) => setSplunkToken(e.target.value)}
                    />
                  </div>
                </div>
                
                <Button className="w-full cyber-button h-9 font-code uppercase text-xs tracking-wider gap-2 mt-4" onClick={handleSaveSiem} disabled={saveConfigMutation.isPending}>
                  <LinkIcon className="h-3.5 w-3.5" /> {saveConfigMutation.isPending ? 'Enabling...' : 'Enable Stream Forwarder'}
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

