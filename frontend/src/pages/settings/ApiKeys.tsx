import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/services/api';
import { Button } from '@/components/ui/button';
import { Key, Plus, Trash2, Copy, Check, ShieldCheck } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';

interface ApiKey {
  id: number;
  name: string;
  prefix: string;
  created_at: string;
  usage_count: number;
  last_used_at: string | null;
  username?: string;
  is_active?: boolean;
}

export default function ApiKeys() {
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const isAdmin = user?.role === 'Admin';

  const [newKeyName, setNewKeyName] = useState('');
  const [generatedKey, setGeneratedKey] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const { data: apiKeys, isLoading } = useQuery<ApiKey[]>({
    queryKey: ['apiKeys'],
    queryFn: async () => {
      const res = await api.get('/apikeys');
      return res.data;
    }
  });

  const { data: allApiKeys, isLoading: isLoadingAll } = useQuery<ApiKey[]>({
    queryKey: ['allApiKeys'],
    queryFn: async () => {
      const res = await api.get('/apikeys/all');
      return res.data;
    },
    enabled: isAdmin
  });

  const generateMutation = useMutation({
    mutationFn: async (name: string) => {
      const res = await api.post('/apikeys', { name });
      return res.data;
    },
    onSuccess: (data) => {
      setGeneratedKey(data.api_key);
      setNewKeyName('');
      queryClient.invalidateQueries({ queryKey: ['apiKeys'] });
      if (isAdmin) queryClient.invalidateQueries({ queryKey: ['allApiKeys'] });
    }
  });

  const revokeMutation = useMutation({
    mutationFn: async (id: number) => {
      await api.delete(`/apikeys/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['apiKeys'] });
      if (isAdmin) queryClient.invalidateQueries({ queryKey: ['allApiKeys'] });
    }
  });

  const handleCopy = () => {
    if (generatedKey) {
      navigator.clipboard.writeText(generatedKey);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto animate-in fade-in duration-300">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 border-b border-border/60 pb-5">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[10px] font-code font-bold uppercase tracking-widest text-primary px-1.5 py-0.5 bg-primary/10 border border-primary/20 rounded">
              SECURITY // IDENTITY
            </span>
            <span className="text-[11px] font-code text-muted-foreground uppercase tracking-widest">
              CREDENTIAL MANAGEMENT
            </span>
          </div>
          <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight font-heading text-foreground uppercase">
            API Access Keys
          </h2>
          <p className="text-muted-foreground text-xs font-mono mt-1">
            Provision cryptographically signed bearer tokens for automated SIEM pipelines, firewalls, and CLI scripts.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="tactical-corner glass-panel px-3.5 py-2 flex items-center gap-3 border-border/80">
            <div>
              <div className="text-[9px] font-code uppercase tracking-widest text-muted-foreground">Active Keys</div>
              <div className="text-base font-bold font-code text-foreground">{apiKeys?.length || 0}</div>
            </div>
            <Key className="w-4 h-4 text-primary" />
          </div>
        </div>
      </div>

      {/* Newly Generated Key Callout */}
      {generatedKey && (
        <div className="tactical-corner glass-panel p-5 space-y-3 border-emerald-500/40 bg-emerald-500/10 dark:bg-emerald-950/20">
          <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400 font-heading font-bold text-sm uppercase">
            <ShieldCheck className="h-4 w-4" /> Cryptographic Bearer Token Generated
          </div>
          <p className="text-xs text-muted-foreground font-mono">
            Store this key securely in your secret manager. For security policy adherence, this token will not be retrievable again.
          </p>
          <div className="flex items-center gap-2">
            <code className="flex-1 p-2.5 bg-background text-foreground border border-border/80 font-mono text-xs break-all selection:bg-primary/20">
              {generatedKey}
            </code>
            <Button 
              variant="outline" 
              onClick={handleCopy} 
              className="shrink-0 h-9 px-4 font-code text-xs uppercase tracking-wider border-border/80"
            >
              {copied ? <Check className="h-3.5 w-3.5 mr-1 text-emerald-500" /> : <Copy className="h-3.5 w-3.5 mr-1" />}
              {copied ? 'Copied' : 'Copy Token'}
            </Button>
          </div>
          <Button 
            variant="ghost" 
            className="w-full text-xs font-code uppercase tracking-wider text-muted-foreground hover:text-foreground h-7" 
            onClick={() => setGeneratedKey(null)}
          >
            I have persisted this key safely
          </Button>
        </div>
      )}

      {/* Grid: Provision + Active Keys */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Create Key Card */}
        <div className="tactical-corner glass-panel p-6 border border-border/80 flex flex-col justify-between space-y-4">
          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-code uppercase tracking-widest font-bold text-foreground">
                Provision New Token
              </h3>
              <Key className="w-4 h-4 text-muted-foreground/60" />
            </div>
            <p className="text-xs text-muted-foreground font-mono mb-4">
              Authorize automated scripts, EDR agent forwarders, or webhook connectors.
            </p>
            <label className="block text-[10px] font-code uppercase tracking-widest text-muted-foreground mb-1.5 font-semibold">
              Token Label / Designation
            </label>
            <input
              type="text"
              placeholder="e.g. Palo Alto Firewall Syslog Connector"
              className="w-full px-3 py-2 bg-secondary/30 dark:bg-secondary/15 border border-border/80 font-mono text-xs text-foreground focus:outline-none focus:border-primary/80"
              value={newKeyName}
              onChange={(e) => setNewKeyName(e.target.value)}
            />
          </div>
          <Button 
            className="w-full cyber-button h-9 font-code text-xs uppercase tracking-wider gap-2" 
            onClick={() => generateMutation.mutate(newKeyName || 'Default API Token')}
            disabled={generateMutation.isPending}
          >
            <Plus className="h-3.5 w-3.5" /> Mint API Token
          </Button>
        </div>

        {/* Active Keys List */}
        <div className="tactical-corner glass-panel p-6 border border-border/80 flex flex-col">
          <div className="flex items-center justify-between mb-3 border-b border-border/40 pb-3">
            <h3 className="text-sm font-code uppercase tracking-widest font-bold text-foreground">
              Active Credentials
            </h3>
            <span className="font-code text-[11px] text-muted-foreground">
              {apiKeys?.length || 0} active
            </span>
          </div>

          <div className="flex-1 overflow-y-auto max-h-[320px] space-y-3 pr-1 scrollbar-thin">
            {isLoading ? (
              <p className="text-muted-foreground text-xs font-code py-6 text-center">Loading credential register...</p>
            ) : apiKeys?.length === 0 ? (
              <p className="text-muted-foreground text-xs font-code py-6 text-center">No active API tokens found for your user.</p>
            ) : (
              apiKeys?.map(key => (
                <div key={key.id} className="p-3 bg-secondary/20 dark:bg-secondary/10 border border-border/50 transition-colors">
                  <div className="flex items-center justify-between mb-1">
                    <p className="font-semibold text-xs text-foreground font-heading">{key.name}</p>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="text-red-500 hover:text-red-600 hover:bg-red-500/10 h-7 w-7"
                      onClick={() => {
                        if (window.confirm('Permanently revoke this API token? Any active daemons using it will be rejected.')) {
                          revokeMutation.mutate(key.id);
                        }
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                  <div className="flex items-center gap-2 text-[11px] font-mono text-muted-foreground">
                    <span className="bg-background px-1.5 py-0.5 border border-border/40 text-foreground">
                      {key.prefix}••••••••
                    </span>
                    <span>•</span>
                    <span>Issued {new Date(key.created_at).toLocaleDateString()}</span>
                  </div>
                  <div className="flex items-center justify-between mt-2 pt-1.5 border-t border-border/30 text-[10px] font-mono text-muted-foreground">
                    <span className="px-1.5 py-0.2 rounded bg-primary/10 text-primary border border-primary/20 font-bold">
                      {key.usage_count} INVOCATIONS
                    </span>
                    <span>{key.last_used_at ? `Last used: ${new Date(key.last_used_at).toLocaleDateString()}` : 'Never invoked'}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Admin Panel for Global Key Monitoring */}
      {isAdmin && (
        <div className="tactical-corner glass-panel border border-border/80 overflow-hidden flex flex-col mt-6">
          <div className="p-4 border-b border-border/60 bg-secondary/30 dark:bg-secondary/15 flex items-center justify-between">
            <div>
              <h3 className="text-xs font-code uppercase tracking-widest font-bold text-foreground">
                Enterprise Authority // Global Token Audit
              </h3>
              <p className="text-[11px] text-muted-foreground font-mono mt-0.5">
                Comprehensive oversight of all minted API credentials across enterprise tenants.
              </p>
            </div>
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-secondary/20 dark:bg-secondary/10 border-b border-border/60 font-code text-[11px] uppercase tracking-widest text-muted-foreground">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Operator</th>
                  <th className="px-4 py-2.5 font-medium">Designation</th>
                  <th className="px-4 py-2.5 font-medium">Key Prefix</th>
                  <th className="px-4 py-2.5 font-medium">Invocations</th>
                  <th className="px-4 py-2.5 font-medium">Last Active</th>
                  <th className="px-4 py-2.5 font-medium text-right">State</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40 font-mono text-xs">
                {isLoadingAll ? (
                  <tr><td colSpan={6} className="py-6 text-center text-muted-foreground font-code text-xs">Querying enterprise keys...</td></tr>
                ) : allApiKeys?.map(k => (
                  <tr key={k.id} className="hover:bg-secondary/20 transition-colors">
                    <td className="px-4 py-2.5 font-medium text-foreground">{k.username}</td>
                    <td className="px-4 py-2.5 text-foreground/80">{k.name}</td>
                    <td className="px-4 py-2.5 text-muted-foreground">{k.prefix}••••</td>
                    <td className="px-4 py-2.5">
                      <span className="bg-primary/10 text-primary border border-primary/20 px-1.5 py-0.5 rounded text-[10px] font-bold">
                        {k.usage_count}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-muted-foreground">
                      {k.last_used_at ? new Date(k.last_used_at).toLocaleDateString() : 'Never'}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      {k.is_active ? (
                        <span className="text-emerald-600 dark:text-emerald-400 text-[10px] font-bold uppercase bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 rounded">
                          ACTIVE
                        </span>
                      ) : (
                        <span className="text-red-600 dark:text-red-400 text-[10px] font-bold uppercase bg-red-500/10 border border-red-500/30 px-2 py-0.5 rounded">
                          REVOKED
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

