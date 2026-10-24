import { useState, useRef } from 'react';
import { 
  useHoneypotEvents, 
  useHoneypotStats, 
  useUploadToHoneypot,
  useCanaryTokens,
  useGenerateCanary,
  useDeleteCanary
} from '@/hooks/useHoneypot';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  Activity, 
  ShieldAlert, 
  Wifi, 
  Globe, 
  Upload, 
  ShieldCheck, 
  Bug,
  Key,
  Trash2,
  Copy,
  Plus,
  Check,
  AlertTriangle
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import KillChainGraph from '@/components/dashboard/KillChainGraph';

function HoneypotUploader() {
  const [file, setFile] = useState<File | null>(null);
  const uploadMutation = useUploadToHoneypot();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleUpload = () => {
    if (file) {
      uploadMutation.mutate(file);
    }
  };

  return (
    <div className="glass-panel border border-border/50 rounded-md p-4 space-y-4">
      <h3 className="text-lg font-semibold flex items-center gap-2">
        <Upload className="h-5 w-5 text-blue-400" /> Upload Sample
      </h3>
      <p className="text-sm text-muted-foreground">
        Upload a suspicious file to the honeypot for immediate sandbox analysis.
      </p>
      
      <div className="flex items-center gap-2">
        <input 
          type="file" 
          ref={fileInputRef} 
          className="hidden" 
          onChange={(e) => setFile(e.target.files?.[0] || null)}
        />
        <Button 
          variant="outline" 
          className="flex-1 justify-start text-muted-foreground truncate"
          onClick={() => fileInputRef.current?.click()}
        >
          {file ? file.name : "Select a file..."}
        </Button>
        <Button 
          onClick={handleUpload} 
          disabled={!file || uploadMutation.isPending}
        >
          {uploadMutation.isPending ? "Uploading..." : "Analyze"}
        </Button>
      </div>

      {uploadMutation.isError && (
        <div className="text-sm text-red-500 bg-red-500/10 p-3 rounded border border-red-500/20">
          Failed to upload file.
        </div>
      )}

      {uploadMutation.isSuccess && uploadMutation.data && (
        <div className="mt-4 space-y-3 bg-black/40 p-4 rounded-md border border-border/50 text-sm">
          <div className="flex items-center justify-between mb-2 pb-2 border-b border-border/50">
            <div className="flex items-center gap-2 font-medium">
              {uploadMutation.data.is_malicious ? (
                <><Bug className="h-4 w-4 text-red-500" /> <span className="text-red-400">Malicious File Detected</span></>
              ) : (
                <><ShieldCheck className="h-4 w-4 text-green-500" /> <span className="text-green-400">File Appears Clean</span></>
              )}
            </div>
            <Badge variant={uploadMutation.data.is_malicious ? "destructive" : "outline"}>
              Score: {uploadMutation.data.threat_score}
            </Badge>
          </div>
          <div className="grid grid-cols-3 gap-2 text-xs">
            <span className="text-muted-foreground">Threat Level:</span>
            <span className={`col-span-2 font-bold ${uploadMutation.data.is_malicious ? 'text-red-400' : 'text-green-400'}`}>
              {uploadMutation.data.threat_level}
            </span>
            
            <span className="text-muted-foreground">Entropy:</span>
            <span className="col-span-2 font-mono flex items-center gap-2">
              {uploadMutation.data.entropy.toFixed(2)} 
              {uploadMutation.data.is_packed && <Badge variant="destructive" className="text-[10px] h-4 px-1">Packed/Encrypted</Badge>}
            </span>

            <span className="text-muted-foreground">MD5:</span>
            <span className="col-span-2 font-mono break-all">{uploadMutation.data.md5}</span>
          </div>
          
          {uploadMutation.data.indicators_found.length > 0 && (
            <div className="pt-2 border-t border-border/50">
              <span className="text-muted-foreground text-xs block mb-1">Suspicious Indicators:</span>
              <div className="flex flex-wrap gap-1">
                {uploadMutation.data.indicators_found.map(ind => (
                  <Badge key={ind} variant="outline" className="bg-red-500/10 text-red-400 border-red-500/20 text-[10px]">
                    {ind}
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function CanaryManager() {
  const { data: tokens, isLoading, refetch } = useCanaryTokens();
  const generateMutation = useGenerateCanary();
  const deleteMutation = useDeleteCanary();
  const [isOpen, setIsOpen] = useState(false);
  const [name, setName] = useState('');
  const [memo, setMemo] = useState('');
  const [tokenType, setTokenType] = useState('HTTP Decoy URL');
  const [copiedToken, setCopiedToken] = useState<string | null>(null);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    await generateMutation.mutateAsync({ name, memo, token_type: tokenType });
    setName('');
    setMemo('');
    setIsOpen(false);
    refetch();
  };

  const handleDelete = async (tokenId: string) => {
    await deleteMutation.mutateAsync(tokenId);
    refetch();
  };

  const copyUrl = (tokenId: string) => {
    const url = `${window.location.origin}/api/canary/auth/${tokenId}`;
    navigator.clipboard.writeText(url);
    setCopiedToken(tokenId);
    setTimeout(() => setCopiedToken(null), 2000);
  };

  const totalTrips = tokens?.reduce((acc, t) => acc + t.trigger_count, 0) || 0;

  return (
    <div className="glass-panel border border-border/50 rounded-md p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/50 pb-4">
        <div>
          <div className="flex items-center gap-3">
            <h3 className="text-xl font-bold flex items-center gap-2">
              <Key className="h-5 w-5 text-amber-500" /> Honey-Tokens & Deception Traps
            </h3>
            <Badge variant="outline" className="font-mono text-xs">
              {tokens?.length || 0} Deployed
            </Badge>
            {totalTrips > 0 && (
              <Badge variant="destructive" className="animate-pulse flex items-center gap-1 text-xs">
                <AlertTriangle className="h-3 w-3" /> {totalTrips} Intrusion{totalTrips > 1 ? 's' : ''} Detected
              </Badge>
            )}
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            Plant persistent decoy credentials and URLs. Any hit instantly alerts analysts and records the attacker's IP.
          </p>
        </div>
        <Button 
          onClick={() => setIsOpen(!isOpen)}
          className="bg-amber-600 hover:bg-amber-700 text-white font-mono text-xs uppercase"
        >
          <Plus className="h-4 w-4 mr-1" /> Deploy Decoy Trap
        </Button>
      </div>

      {isOpen && (
        <form onSubmit={handleCreate} className="bg-black/40 border border-amber-500/30 p-4 rounded-md space-y-3">
          <h4 className="font-bold text-sm text-amber-400 font-mono">Create New Deception Token</h4>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="text-xs text-muted-foreground block mb-1">Trap Name / Target</label>
              <input 
                type="text" 
                value={name} 
                onChange={(e) => setName(e.target.value)} 
                placeholder="e.g. prod-db-credentials.env" 
                className="w-full bg-secondary/50 border border-border px-3 py-1.5 text-xs rounded text-foreground focus:outline-none focus:border-amber-500"
                required
              />
            </div>
            <div>
              <label className="text-xs text-muted-foreground block mb-1">Decoy Type</label>
              <select 
                value={tokenType} 
                onChange={(e) => setTokenType(e.target.value)}
                className="w-full bg-secondary/50 border border-border px-3 py-1.5 text-xs rounded text-foreground focus:outline-none focus:border-amber-500"
              >
                <option value="HTTP Decoy URL">HTTP Decoy URL (Web Trap)</option>
                <option value="Fake API Key">Fake API Key Header</option>
                <option value="Database Credentials">Database Credential URL</option>
                <option value="Confidential File Link">Confidential File Bait</option>
              </select>
            </div>
            <div>
              <label className="text-xs text-muted-foreground block mb-1">Bait Memo / Deployment Location</label>
              <input 
                type="text" 
                value={memo} 
                onChange={(e) => setMemo(e.target.value)} 
                placeholder="e.g. Stored in /var/www/.env on Honeypot" 
                className="w-full bg-secondary/50 border border-border px-3 py-1.5 text-xs rounded text-foreground focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" size="sm" onClick={() => setIsOpen(false)}>Cancel</Button>
            <Button type="submit" size="sm" disabled={generateMutation.isPending} className="bg-amber-600 hover:bg-amber-700">
              {generateMutation.isPending ? "Deploying..." : "Deploy Trap"}
            </Button>
          </div>
        </form>
      )}

      <div className="rounded-md border border-border/50 overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="border-border/50 hover:bg-transparent">
              <TableHead>Trap Identifier</TableHead>
              <TableHead>Type & Placement</TableHead>
              <TableHead>Bait Trap URL</TableHead>
              <TableHead>Trips</TableHead>
              <TableHead>Last Attacker IP</TableHead>
              <TableHead className="w-16">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                  Loading deception traps...
                </TableCell>
              </TableRow>
            ) : !tokens || tokens.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                  No Honey-Tokens deployed yet. Click "Deploy Decoy Trap" to place a bait link.
                </TableCell>
              </TableRow>
            ) : (
              tokens.map((token: any) => (
                <TableRow key={token.token_id} className={`border-border/50 hover:bg-secondary/30 transition-colors ${token.trigger_count > 0 ? 'bg-red-500/5' : ''}`}>
                  <TableCell className="font-medium">
                    <div className="flex items-center gap-2">
                      <Key className={`h-4 w-4 ${token.trigger_count > 0 ? 'text-red-500' : 'text-amber-500'}`} />
                      <span className="font-bold text-foreground text-sm">{token.name}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="text-xs font-mono">{token.token_type}</div>
                    {token.memo && <div className="text-[11px] text-muted-foreground truncate max-w-xs">{token.memo}</div>}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <code className="text-xs font-mono bg-black/40 px-2 py-1 rounded text-amber-300 truncate max-w-[220px]">
                        /api/canary/auth/{token.token_id.slice(0, 12)}...
                      </code>
                      <Button 
                        size="sm" 
                        variant="ghost" 
                        className="h-7 px-2 text-xs"
                        onClick={() => copyUrl(token.token_id)}
                        title="Copy full bait URL"
                      >
                        {copiedToken === token.token_id ? (
                          <Check className="h-3.5 w-3.5 text-green-500" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </Button>
                    </div>
                  </TableCell>
                  <TableCell>
                    {token.trigger_count > 0 ? (
                      <Badge variant="destructive" className="font-mono animate-pulse">
                        {token.trigger_count} HITS
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="font-mono text-muted-foreground">
                        0 (Armed)
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    {token.last_attacker_ip ? (
                      <span className="font-mono text-xs text-red-400 font-semibold">{token.last_attacker_ip}</span>
                    ) : (
                      <span className="text-xs text-muted-foreground">None</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <Button 
                      size="sm" 
                      variant="ghost" 
                      className="h-7 w-7 p-0 text-muted-foreground hover:text-red-500"
                      onClick={() => handleDelete(token.token_id)}
                      title="Revoke Canary Token"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}


export default function HoneypotDashboard() {
  const { data: events, isLoading: eventsLoading } = useHoneypotEvents();
  const { data: stats, isLoading: statsLoading } = useHoneypotStats();

  const getPortBadge = (port: number) => {
    if ([22, 23, 3389, 445].includes(port)) {
      return <Badge variant="destructive" className="font-mono">{port}</Badge>;
    }
    return <Badge className="bg-yellow-500 hover:bg-yellow-600 font-mono">{port}</Badge>;
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div>
        <h2 className="text-3xl font-bold tracking-tight text-foreground flex items-center gap-2">
          <Activity className="h-8 w-8 text-primary" />
          Honeypot Monitor
        </h2>
        <p className="text-muted-foreground mt-1">
          Live telemetry from globally distributed decoy sensors.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Live Feed (takes up 2 columns on large screens) */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <Wifi className="h-5 w-5 text-muted-foreground" /> Live Attack Feed
            </h3>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <span className="relative flex h-2 w-2">
                <span className="relative inline-flex rounded-full h-2 w-2 bg-primary"></span>
              </span>
              Auto-updating
            </div>
          </div>

          <div className="glass-panel border border-border/50 rounded-md overflow-hidden">
            <div className="max-h-[500px] overflow-y-auto">
              <Table>
                <TableHeader className="bg-secondary/50 sticky top-0 z-10">
                  <TableRow>
                    <TableHead>Timestamp</TableHead>
                    <TableHead>Source IP</TableHead>
                    <TableHead>Country</TableHead>
                    <TableHead>Target Port</TableHead>
                    <TableHead>Protocol</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {eventsLoading ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                        Establishing secure connection to sensors...
                      </TableCell>
                    </TableRow>
                  ) : !events || events.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                        No recent events detected.
                      </TableCell>
                    </TableRow>
                  ) : (
                    events.map((evt) => (
                      <TableRow key={evt.id} className="border-border/50 hover:bg-muted/50 transition-colors animate-in slide-in-from-top-2">
                        <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                          {new Date(evt.timestamp).toLocaleTimeString()}
                        </TableCell>
                        <TableCell className="font-mono text-sm font-medium">
                          {evt.source_ip}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Globe className="h-4 w-4 text-muted-foreground" />
                            <span className="font-medium">{evt.country}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          {getPortBadge(evt.target_port)}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="text-xs">{evt.protocol}</Badge>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </div>

          <div className="mt-6">
            <h3 className="text-lg font-semibold flex items-center gap-2 mb-4">
              <Activity className="h-5 w-5 text-purple-400" /> Interactive Kill-Chain Visualizer
            </h3>
            <p className="text-sm text-muted-foreground mb-4">
              Real-time progression of detected attacks through the cyber kill chain.
            </p>
            <KillChainGraph />
          </div>
        </div>

        {/* Right Column: Stats & Charts & Upload */}
        <div className="space-y-6">
          <h3 className="text-lg font-semibold flex items-center gap-2">
            <ShieldAlert className="h-5 w-5 text-red-400" /> Threat Analytics
          </h3>
          
          {statsLoading || !stats ? (
            <div className="glass-panel border border-border/50 rounded-md h-64 flex items-center justify-center text-muted-foreground">
              Loading analytics...
            </div>
          ) : (
            <>
              {/* Top Ports Chart */}
              <div className="glass-panel border border-border/50 rounded-md p-4">
                <h4 className="text-sm font-medium text-muted-foreground mb-4">Top Targeted Services (24h)</h4>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={stats.top_ports} layout="vertical" margin={{ top: 0, right: 0, left: 30, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#333" horizontal={true} vertical={false} />
                      <XAxis type="number" hide />
                      <YAxis dataKey="port" type="category" axisLine={false} tickLine={false} tick={{ fill: '#888', fontSize: 12 }} />
                      <Tooltip 
                        contentStyle={{ backgroundColor: '#1f2937', border: '1px solid #374151', borderRadius: '6px' }}
                        cursor={{ fill: 'rgba(255, 255, 255, 0.05)' }}
                      />
                      <Bar dataKey="attacks" fill="#ef4444" radius={[0, 4, 4, 0]} barSize={20} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Top Countries List */}
              <div className="glass-panel border border-border/50 rounded-md p-4">
                <h4 className="text-sm font-medium text-muted-foreground mb-4">Top Origin Countries</h4>
                <div className="space-y-3">
                  {stats.top_countries.map((c, idx) => (
                    <div key={idx} className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-muted-foreground font-mono w-4">{idx + 1}.</span>
                        <span className="font-medium">{c.country}</span>
                      </div>
                      <span className="font-mono text-sm">{c.attacks.toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              </div>
              
              <HoneypotUploader />
            </>
          )}
        </div>
      </div>

      {/* Deception Command Center / Honey-Tokens */}
      <CanaryManager />
    </div>
  );
}

