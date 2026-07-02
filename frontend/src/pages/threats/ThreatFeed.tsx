import { useState } from 'react';
import { useThreats, useUpdateThreat, useSimulateAggregation } from '@/hooks/useThreats';
import type { ThreatIoC } from '@/hooks/useThreats';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2, ShieldAlert, Globe, Server, Hash, DownloadCloud, Ban, CheckCircle } from 'lucide-react';

export default function ThreatFeed() {
  const [filterType, setFilterType] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('Active');
  
  const { data: threats, isLoading, isError } = useThreats(
    filterType === 'all' ? undefined : filterType, 
    filterStatus === 'all' ? undefined : filterStatus
  );
  
  const updateMutation = useUpdateThreat();
  const aggregateMutation = useSimulateAggregation();

  const handleUpdateStatus = async (id: number, status: string) => {
    await updateMutation.mutateAsync({ id, data: { status } });
  };

  const getSeverityBadge = (severity: string) => {
    switch (severity) {
      case 'Critical': return <Badge variant="destructive">{severity}</Badge>;
      case 'High': return <Badge className="bg-orange-500 hover:bg-orange-600">{severity}</Badge>;
      case 'Medium': return <Badge className="bg-yellow-500 hover:bg-yellow-600">{severity}</Badge>;
      default: return <Badge className="bg-blue-500 hover:bg-blue-600">{severity}</Badge>;
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'IP': return <Server className="h-4 w-4 text-cyan-500" />;
      case 'URL': return <Globe className="h-4 w-4 text-purple-500" />;
      case 'Domain': return <Globe className="h-4 w-4 text-blue-500" />;
      case 'Hash': return <Hash className="h-4 w-4 text-emerald-500" />;
      default: return <ShieldAlert className="h-4 w-4" />;
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-foreground flex items-center gap-2">
            Threat Intelligence Feed
          </h2>
          <p className="text-muted-foreground mt-1">
            Real-time Indicators of Compromise (IoCs) aggregated from multiple sources.
          </p>
        </div>
        <Button 
          onClick={() => aggregateMutation.mutate(20)} 
          disabled={aggregateMutation.isPending}
          className="bg-indigo-600 hover:bg-indigo-700"
        >
          {aggregateMutation.isPending ? (
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
          ) : (
            <DownloadCloud className="h-4 w-4 mr-2" />
          )}
          Simulate Aggregation
        </Button>
      </div>

      <div className="flex gap-4 items-center p-4 glass-panel rounded-md border border-border/50">
        <div className="space-y-1">
          <label className="text-xs font-medium text-muted-foreground">Type Filter</label>
          <Select value={filterType} onValueChange={setFilterType}>
            <SelectTrigger className="w-[180px] bg-secondary/50">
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
          <label className="text-xs font-medium text-muted-foreground">Status Filter</label>
          <Select value={filterStatus} onValueChange={setFilterStatus}>
            <SelectTrigger className="w-[180px] bg-secondary/50">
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

      <div className="glass-panel rounded-md border border-border/50">
        <Table>
          <TableHeader>
            <TableRow className="border-border/50 hover:bg-transparent">
              <TableHead>Indicator</TableHead>
              <TableHead>Source</TableHead>
              <TableHead>Confidence</TableHead>
              <TableHead>Severity</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={5} className="h-32 text-center">
                  <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto" />
                </TableCell>
              </TableRow>
            ) : isError ? (
              <TableRow>
                <TableCell colSpan={5} className="h-32 text-center text-destructive">
                  Failed to load threat feed.
                </TableCell>
              </TableRow>
            ) : !threats || threats.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="h-32 text-center text-muted-foreground">
                  No threats found matching criteria.
                </TableCell>
              </TableRow>
            ) : (
              threats.map((ioc: ThreatIoC) => (
                <TableRow key={ioc.id} className="border-border/50 hover:bg-secondary/30 transition-colors">
                  <TableCell>
                    <div className="flex items-center gap-2">
                      {getTypeIcon(ioc.type)}
                      <span className="font-mono text-sm">{ioc.indicator}</span>
                    </div>
                  </TableCell>
                  <TableCell>{ioc.source}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <div className="w-16 h-2 bg-secondary rounded-full overflow-hidden">
                        <div 
                          className={`h-full ${ioc.confidence > 80 ? 'bg-red-500' : ioc.confidence > 50 ? 'bg-yellow-500' : 'bg-blue-500'}`}
                          style={{ width: `${ioc.confidence}%` }}
                        />
                      </div>
                      <span className="text-xs text-muted-foreground">{ioc.confidence}%</span>
                    </div>
                  </TableCell>
                  <TableCell>{getSeverityBadge(ioc.severity)}</TableCell>
                  <TableCell>
                    {ioc.status === 'Active' ? (
                      <div className="flex gap-2">
                        <Button 
                          variant="outline" 
                          size="sm" 
                          className="h-8 border-red-500/50 hover:bg-red-500/10 text-red-500"
                          onClick={() => handleUpdateStatus(ioc.id, 'Blocked')}
                        >
                          <Ban className="h-3 w-3 mr-1" /> Block
                        </Button>
                        <Button 
                          variant="outline" 
                          size="sm" 
                          className="h-8 border-emerald-500/50 hover:bg-emerald-500/10 text-emerald-500"
                          onClick={() => handleUpdateStatus(ioc.id, 'False Positive')}
                        >
                          <CheckCircle className="h-3 w-3 mr-1" /> FP
                        </Button>
                      </div>
                    ) : (
                      <Badge variant="outline" className={ioc.status === 'Blocked' ? 'text-red-500' : 'text-emerald-500'}>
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
