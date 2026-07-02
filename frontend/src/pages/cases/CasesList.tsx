import { useNavigate } from 'react-router-dom';
import { useCases } from '@/hooks/useCases';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Loader2, Plus, ShieldAlert } from 'lucide-react';

export default function CasesList() {
  const { data: cases, isLoading, isError } = useCases();
  const navigate = useNavigate();

  const getSeverityBadge = (severity: string) => {
    switch (severity) {
      case 'Critical': return <Badge variant="destructive">{severity}</Badge>;
      case 'High': return <Badge className="bg-orange-500 hover:bg-orange-600">{severity}</Badge>;
      case 'Medium': return <Badge className="bg-yellow-500 hover:bg-yellow-600">{severity}</Badge>;
      default: return <Badge className="bg-blue-500 hover:bg-blue-600">{severity}</Badge>;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'Open': return <Badge variant="outline" className="border-red-500 text-red-500">{status}</Badge>;
      case 'In Progress': return <Badge variant="outline" className="border-yellow-500 text-yellow-500">{status}</Badge>;
      case 'Resolved': return <Badge variant="outline" className="border-emerald-500 text-emerald-500">{status}</Badge>;
      default: return <Badge variant="outline">{status}</Badge>;
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-[80vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex h-[80vh] items-center justify-center text-destructive">
        <ShieldAlert className="h-6 w-6 mr-2" />
        Failed to load cases.
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-foreground flex items-center gap-2">
            Incident Cases
          </h2>
          <p className="text-muted-foreground mt-1">
            Manage and resolve security incidents.
          </p>
        </div>
        <Button onClick={() => navigate('/cases/new')}>
          <Plus className="h-4 w-4 mr-2" /> New Case
        </Button>
      </div>

      <div className="glass-panel rounded-md border border-border/50">
        <Table>
          <TableHeader>
            <TableRow className="border-border/50 hover:bg-transparent">
              <TableHead>ID</TableHead>
              <TableHead>Title</TableHead>
              <TableHead>Severity</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Assignee</TableHead>
              <TableHead>Created</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {!cases || cases.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                  No cases found.
                </TableCell>
              </TableRow>
            ) : (
              cases.map((c) => (
                <TableRow 
                  key={c.id} 
                  className="cursor-pointer border-border/50 hover:bg-secondary/50 transition-colors"
                  onClick={() => navigate(`/cases/${c.id}`)}
                >
                  <TableCell className="font-medium">#{c.id}</TableCell>
                  <TableCell>{c.title}</TableCell>
                  <TableCell>{getSeverityBadge(c.severity)}</TableCell>
                  <TableCell>{getStatusBadge(c.status)}</TableCell>
                  <TableCell>{c.assignee_username || <span className="text-muted-foreground italic">Unassigned</span>}</TableCell>
                  <TableCell>{new Date(c.created_at).toLocaleDateString()}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
