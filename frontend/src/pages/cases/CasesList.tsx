import { useNavigate } from 'react-router-dom';
import { useCases } from '@/hooks/useCases';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Loader2, Plus, ShieldAlert, FolderKanban, Activity, CheckCircle2 } from 'lucide-react';

export default function CasesList() {
  const { data: cases, isLoading, isError } = useCases();
  const navigate = useNavigate();

  const getSeverityBadge = (severity: string) => {
    switch (severity) {
      case 'Critical':
        return (
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-code font-semibold uppercase tracking-wider bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/30">
            <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
            CRITICAL
          </span>
        );
      case 'High':
        return (
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-code font-semibold uppercase tracking-wider bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/30">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
            HIGH
          </span>
        );
      case 'Medium':
        return (
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-code font-semibold uppercase tracking-wider bg-sky-500/10 text-sky-600 dark:text-sky-400 border border-sky-500/30">
            <span className="w-1.5 h-1.5 rounded-full bg-sky-500" />
            MEDIUM
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-code font-semibold uppercase tracking-wider bg-slate-500/10 text-slate-600 dark:text-slate-400 border border-slate-500/30">
            <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
            LOW
          </span>
        );
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'Open':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-code font-medium uppercase tracking-wider bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20">
            <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
            OPEN
          </span>
        );
      case 'In Progress':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-code font-medium uppercase tracking-wider bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
            IN PROGRESS
          </span>
        );
      case 'Resolved':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-code font-medium uppercase tracking-wider bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            RESOLVED
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-code font-medium uppercase tracking-wider bg-slate-500/10 text-slate-600 dark:text-slate-400 border border-slate-500/20">
            {status}
          </span>
        );
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-[70vh] items-center justify-center">
        <div className="text-center space-y-3">
          <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto" />
          <p className="font-code text-xs uppercase tracking-widest text-muted-foreground">Loading Incident Register...</p>
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex h-[70vh] items-center justify-center">
        <div className="tactical-corner glass-panel p-8 text-center max-w-md border-red-500/30">
          <ShieldAlert className="h-8 w-8 text-red-500 mx-auto mb-3" />
          <h3 className="font-code text-sm font-bold uppercase tracking-wider text-red-500">Telemetry Interrupted</h3>
          <p className="text-xs text-muted-foreground mt-2">Failed to load incident cases from the security registry.</p>
        </div>
      </div>
    );
  }

  const totalCases = cases?.length || 0;
  const criticalCount = cases?.filter(c => c.severity === 'Critical').length || 0;
  const activeCount = cases?.filter(c => c.status === 'Open' || c.status === 'In Progress').length || 0;
  const resolvedCount = cases?.filter(c => c.status === 'Resolved').length || 0;

  return (
    <div className="space-y-6 animate-in fade-in duration-300 max-w-7xl mx-auto">
      {/* Top Header Bar */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 border-b border-border/60 pb-5">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[10px] font-code font-bold uppercase tracking-widest text-primary px-1.5 py-0.5 bg-primary/10 border border-primary/20 rounded">
              SECTOR 04 // OPS
            </span>
            <span className="text-[11px] font-code text-muted-foreground uppercase tracking-widest">
              INCIDENT RESPONSE DOSSIERS
            </span>
          </div>
          <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight font-heading text-foreground uppercase">
            Incident Command
          </h2>
          <p className="text-muted-foreground text-xs font-mono mt-1">
            Active investigation workflows, containment playbooks, and mitigation audits.
          </p>
        </div>
        
        <Button 
          onClick={() => navigate('/cases/new')} 
          className="cyber-button h-9 px-4 font-code text-xs tracking-wider uppercase flex items-center gap-2"
        >
          <Plus className="h-3.5 w-3.5" /> Open New Case
        </Button>
      </div>

      {/* Telemetry Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="tactical-corner glass-panel p-4 flex items-center justify-between">
          <div>
            <div className="text-[10px] font-code uppercase tracking-widest text-muted-foreground">Total Files</div>
            <div className="text-2xl font-bold font-code text-foreground mt-1">{totalCases}</div>
          </div>
          <FolderKanban className="h-5 w-5 text-muted-foreground/60" />
        </div>

        <div className="tactical-corner glass-panel p-4 flex items-center justify-between border-red-500/20">
          <div>
            <div className="text-[10px] font-code uppercase tracking-widest text-red-500/80">Critical Severity</div>
            <div className="text-2xl font-bold font-code text-red-600 dark:text-red-400 mt-1">{criticalCount}</div>
          </div>
          <ShieldAlert className="h-5 w-5 text-red-500/60" />
        </div>

        <div className="tactical-corner glass-panel p-4 flex items-center justify-between border-amber-500/20">
          <div>
            <div className="text-[10px] font-code uppercase tracking-widest text-amber-500/80">Active Triage</div>
            <div className="text-2xl font-bold font-code text-amber-600 dark:text-amber-400 mt-1">{activeCount}</div>
          </div>
          <Activity className="h-5 w-5 text-amber-500/60" />
        </div>

        <div className="tactical-corner glass-panel p-4 flex items-center justify-between border-emerald-500/20">
          <div>
            <div className="text-[10px] font-code uppercase tracking-widest text-emerald-500/80">Resolved</div>
            <div className="text-2xl font-bold font-code text-emerald-600 dark:text-emerald-400 mt-1">{resolvedCount}</div>
          </div>
          <CheckCircle2 className="h-5 w-5 text-emerald-500/60" />
        </div>
      </div>

      {/* Main Table Panel */}
      <div className="tactical-corner glass-panel overflow-hidden border border-border/80">
        <div className="p-3 bg-secondary/30 dark:bg-secondary/15 border-b border-border/60 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-primary/70 animate-pulse" />
            <span className="font-code text-xs uppercase tracking-widest font-semibold text-foreground">
              Incident Registry Stream
            </span>
          </div>
          <span className="font-code text-[11px] text-muted-foreground">
            {cases?.length || 0} dossiers indexed
          </span>
        </div>

        <Table className="font-sans text-sm">
          <TableHeader className="bg-secondary/20 dark:bg-secondary/10">
            <TableRow className="border-border/60 hover:bg-transparent">
              <TableHead className="font-code uppercase tracking-widest text-[11px] text-muted-foreground w-20">Case ID</TableHead>
              <TableHead className="font-code uppercase tracking-widest text-[11px] text-muted-foreground">Incident Title</TableHead>
              <TableHead className="font-code uppercase tracking-widest text-[11px] text-muted-foreground w-32">Severity</TableHead>
              <TableHead className="font-code uppercase tracking-widest text-[11px] text-muted-foreground w-36">Status</TableHead>
              <TableHead className="font-code uppercase tracking-widest text-[11px] text-muted-foreground w-40">Assignee</TableHead>
              <TableHead className="font-code uppercase tracking-widest text-[11px] text-muted-foreground text-right w-32">Reported</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {!cases || cases.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="h-32 text-center text-muted-foreground font-code text-xs">
                  NO ACTIVE INCIDENT CASES FOUND IN DATABASE.
                </TableCell>
              </TableRow>
            ) : (
              cases.map((c) => (
                <TableRow 
                  key={c.id} 
                  className="cursor-pointer border-border/40 hover:bg-secondary/40 dark:hover:bg-secondary/20 transition-colors"
                  onClick={() => navigate(`/cases/${c.id}`)}
                >
                  <TableCell className="font-code font-bold text-xs text-primary">
                    #{String(c.id).padStart(4, '0')}
                  </TableCell>
                  <TableCell className="font-medium text-foreground">
                    {c.title}
                  </TableCell>
                  <TableCell>{getSeverityBadge(c.severity)}</TableCell>
                  <TableCell>{getStatusBadge(c.status)}</TableCell>
                  <TableCell className="font-code text-xs text-muted-foreground">
                    {c.assignee_username ? (
                      <span className="text-foreground font-medium">{c.assignee_username}</span>
                    ) : (
                      <span className="text-muted-foreground/60 italic">Unassigned</span>
                    )}
                  </TableCell>
                  <TableCell className="font-code text-xs text-muted-foreground text-right">
                    {new Date(c.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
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

