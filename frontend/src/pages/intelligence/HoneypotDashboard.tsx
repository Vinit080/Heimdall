import { useHoneypotEvents, useHoneypotStats } from '@/hooks/useHoneypot';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Activity, ShieldAlert, Wifi, Globe } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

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
          <Activity className="h-8 w-8 text-cyan-500 animate-pulse" />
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
              <Wifi className="h-5 w-5 text-cyan-400" /> Live Attack Feed
            </h3>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <span className="relative flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-cyan-500"></span>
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
                      <TableRow key={evt.id} className="border-border/50 hover:bg-cyan-900/10 transition-colors animate-in slide-in-from-top-2">
                        <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                          {new Date(evt.timestamp).toLocaleTimeString()}
                        </TableCell>
                        <TableCell className="font-mono text-sm text-cyan-400">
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
        </div>

        {/* Right Column: Stats & Charts */}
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
                      <span className="font-mono text-sm text-cyan-400">{c.attacks.toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
