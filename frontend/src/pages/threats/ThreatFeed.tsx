import { useState } from 'react';
import { useThreats, useUpdateThreat } from '@/hooks/useThreats';
import type { ThreatIoC } from '@/hooks/useThreats';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2, ShieldAlert, Globe, Server, Hash, Ban, CheckCircle, Database } from 'lucide-react';

export default function ThreatFeed() {
  const [filterType, setFilterType] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('Active');
  
  const { data: threats, isLoading, isError } = useThreats(
    filterType === 'all' ? undefined : filterType, 
    filterStatus === 'all' ? undefined : filterStatus
  );
  
  const updateMutation = useUpdateThreat();

  const handleUpdateStatus = async (id: number, status: string) => {
    await updateMutation.mutateAsync({ id, data: { status } });
  };

  const getSeverityBadge = (severity: string) => {
    switch (severity) {
      case 'Critical':
        return <Badge variant="destructive" className="font-mono text-[10px] tracking-wider uppercase">{severity}</Badge>;
      case 'High':
        return <Badge className="bg-amber-600 hover:bg-amber-700 text-white font-mono text-[10px] tracking-wider uppercase">{severity}</Badge>;
      case 'Medium':
        return <Badge className="bg-yellow-600 hover:bg-yellow-700 text-white font-mono text-[10px] tracking-wider uppercase">{severity}</Badge>;
      default:
        return <Badge variant="outline" className="font-mono text-[10px] tracking-wider uppercase">{severity}</Badge>;
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'IP': return <Server className="h-4 w-4 text-cyan-600 dark:text-cyan-400" />;
      case 'URL': return <Globe className="h-4 w-4 text-purple-600 dark:text-purple-400" />;
      case 'Domain': return <Globe className="h-4 w-4 text-blue-600 dark:text-blue-400" />;
      case 'Hash': return <Hash className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />;
      default: return <ShieldAlert className="h-4 w-4" />;
    }
  };

  const activeCount = threats?.filter(t => t.status === 'Active').length || 0;
  const blockedCount = threats?.filter(t => t.status === 'Blocked').length || 0;

  return (
    <div className="space-y-6 animate-in fade-in duration-500 max-w-7xl mx-auto">
      {/* Aerospace Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border/80 pb-5">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Database className="w-4 h-4 text-primary" />
            <span className="text-[10px] font-mono tracking-widest text-muted-foreground uppercase font-semibold">
              TELEMETRY DATABASE // IOC REPOSITORY
            </span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground uppercase font-code">
            THREAT INTELLIGENCE FEED
          </h2>
          <p className="text-muted-foreground mt-1 text-xs font-mono">
            Direct indicator ingestion captured across active honeypots, tarpits, and fleet sensors.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="telemetry-chip">
            <span className="text-muted-foreground">ACTIVE:</span>
            <span className="text-foreground font-bold">{activeCount}</span>
          </div>
          <div className="telemetry-chip">
            <span className="text-muted-foreground">BLOCKED:</span>
            <span className="text-rose-500 font-bold">{blockedCount}</span>
          </div>
          <div className="telemetry-chip">
            <span className="text-muted-foreground">TOTAL:</span>
            <span className="text-foreground font-bold">{threats?.length || 0}</span>
          </div>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-wrap gap-4 items-center p-4 glass-panel tactical-corner rounded-md">
        <div className="space-y-1">
          <label className="text-[11px] font-mono text-muted-foreground uppercase tracking-wider block">Indicator Type</label>
          <Select value={filterType} onValueChange={setFilterType}>
            <SelectTrigger className="w-[180px] bg-secondary/50 font-mono text-xs">
              <SelectValue placeholder="All Types" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Types</SelectItem>
              <SelectItem value="IP">IP Address</SelectItem>
              <SelectItem value="URL">URL</SelectItem>
              <SelectItem value="Domain">Domain</SelectItem>
              <SelectItem value="Hash">File Hash</SelectItem>
            </SelectContent>
          </Select>
        </div>
        
        <div className="space-y-1">
          <label className="text-[11px] font-mono text-muted-foreground uppercase tracking-wider block">Operational Status</label>
          <Select value={filterStatus} onValueChange={setFilterStatus}>
            <SelectTrigger className="w-[180px] bg-secondary/50 font-mono text-xs">
              <SelectValue placeholder="All Statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="Active">Active</SelectItem>
              <SelectItem value="Blocked">Blocked</SelectItem>
              <SelectItem value="False Positive">False Positive</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Main IOC Table */}
      <div className="glass-panel tactical-corner rounded-md overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="border-border/60 hover:bg-transparent font-mono text-xs uppercase tracking-wider">
              <TableHead>Indicator</TableHead>
              <TableHead>Source Provenance</TableHead>
              <TableHead>Confidence Index</TableHead>
              <TableHead>Severity</TableHead>
              <TableHead className="w-36 text-right">Containment</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={5} className="h-32 text-center">
                  <Loader2 className="h-6 w-6 animate-spin text-primary mx-auto" />
                </TableCell>
              </TableRow>
            ) : isError ? (
              <TableRow>
                <TableCell colSpan={5} className="h-32 text-center text-rose-500 font-mono text-xs">
                  Failed to load threat feed. Verify backend service status.
                </TableCell>
              </TableRow>
            ) : !threats || threats.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="h-32 text-center text-muted-foreground font-mono text-xs">
                  No threat indicators found matching current filter telemetry.
                </TableCell>
              </TableRow>
            ) : (
              threats.map((ioc: ThreatIoC) => (
                <TableRow key={ioc.id} className="border-border/50 hover:bg-secondary/40 transition-colors">
                  <TableCell>
                    <div className="flex items-center gap-2.5">
                      {getTypeIcon(ioc.type)}
                      <span className="font-mono text-xs font-semibold text-foreground tracking-tight select-all">
                        {ioc.indicator}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="font-mono text-xs text-muted-foreground">
                    {ioc.source}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2 font-mono text-xs">
                      <div className="w-20 h-1.5 bg-secondary rounded-full overflow-hidden">
                        <div 
                          className={`h-full ${ioc.confidence > 80 ? 'bg-rose-500' : ioc.confidence > 50 ? 'bg-amber-500' : 'bg-blue-500'}`}
                          style={{ width: `${ioc.confidence}%` }}
                        />
                      </div>
                      <span className="text-[11px] text-muted-foreground">{ioc.confidence}%</span>
                    </div>
                  </TableCell>
                  <TableCell>{getSeverityBadge(ioc.severity)}</TableCell>
                  <TableCell className="text-right">
                    {ioc.status === 'Active' ? (
                      <div className="flex justify-end gap-1.5">
                        <Button 
                          variant="outline" 
                          size="sm" 
                          className="h-7 px-2 font-mono text-[10px] tracking-wider uppercase border-rose-500/40 hover:bg-rose-500/10 text-rose-600 dark:text-rose-400"
                          onClick={() => handleUpdateStatus(ioc.id, 'Blocked')}
                        >
                          <Ban className="h-3 w-3 mr-1" /> Block
                        </Button>
                        <Button 
                          variant="outline" 
                          size="sm" 
                          className="h-7 px-2 font-mono text-[10px] tracking-wider uppercase border-emerald-500/40 hover:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                          onClick={() => handleUpdateStatus(ioc.id, 'False Positive')}
                        >
                          <CheckCircle className="h-3 w-3 mr-1" /> FP
                        </Button>
                      </div>
                    ) : (
                      <Badge variant="outline" className={`font-mono text-[10px] uppercase tracking-wider ${ioc.status === 'Blocked' ? 'text-rose-500 border-rose-500/30' : 'text-emerald-500 border-emerald-500/30'}`}>
                        {ioc.status}
                      </Badge>
                    )}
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
