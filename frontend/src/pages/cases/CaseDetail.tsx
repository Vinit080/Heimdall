import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useCase, useUpdateCase, useCreateCase, useDeleteCase } from '@/hooks/useCases';
import { useAuthStore } from '@/store/authStore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Loader2, ArrowLeft, Trash2, Shield, Save, UserCheck, Clock } from 'lucide-react';

export default function CaseDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isNew = id === 'new';
  
  const { data: caseData, isLoading } = useCase(isNew ? '' : (id as string));
  const createMutation = useCreateCase();
  const updateMutation = useUpdateCase();
  const deleteMutation = useDeleteCase();
  const currentUser = useAuthStore(state => state.user);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [severity, setSeverity] = useState<'Low' | 'Medium' | 'High' | 'Critical'>('Low');
  const [status, setStatus] = useState<'Open' | 'In Progress' | 'Resolved' | 'Closed'>('Open');
  const [assigneeId, setAssigneeId] = useState<string>('unassigned');

  useEffect(() => {
    if (caseData && !isNew) {
      setTitle(caseData.title);
      setDescription(caseData.description || '');
      setSeverity(caseData.severity);
      setStatus(caseData.status);
      setAssigneeId(caseData.assignee_id ? String(caseData.assignee_id) : 'unassigned');
    }
  }, [caseData, isNew]);

  if (isLoading && !isNew) {
    return (
      <div className="flex h-[70vh] items-center justify-center">
        <div className="text-center space-y-3">
          <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto" />
          <p className="font-code text-xs uppercase tracking-widest text-muted-foreground">Loading Incident Dossier #{id}...</p>
        </div>
      </div>
    );
  }

  const handleSave = async () => {
    const payload = {
      title,
      description,
      severity,
      ...(isNew ? {} : { 
        status, 
        assignee_id: assigneeId === 'unassigned' ? null : parseInt(assigneeId) 
      })
    };

    try {
      if (isNew) {
        await createMutation.mutateAsync(payload);
        navigate('/cases');
      } else {
        await updateMutation.mutateAsync({ id: parseInt(id as string), data: payload });
        navigate('/cases');
      }
    } catch (error) {
      console.error('Failed to save case', error);
    }
  };

  const handleDelete = async () => {
    if (confirm('Permanently decommission this incident case record?')) {
      try {
        await deleteMutation.mutateAsync(parseInt(id as string));
        navigate('/cases');
      } catch (error) {
        console.error('Failed to delete case', error);
        alert('Failed to delete case. Administrator clearance required.');
      }
    }
  };

  const handleAssignToMe = () => {
    if (currentUser) {
      setAssigneeId(String(currentUser.id));
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300 max-w-5xl mx-auto">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/60 pb-5">
        <div className="flex items-center gap-3">
          <Button 
            variant="outline" 
            size="icon" 
            onClick={() => navigate('/cases')}
            className="h-9 w-9 border-border/80 hover:bg-secondary/40"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-code font-bold uppercase tracking-widest text-primary px-1.5 py-0.5 bg-primary/10 border border-primary/20 rounded">
                {isNew ? 'PROVISIONING' : `DOSSIER // #${String(id).padStart(4, '0')}`}
              </span>
              {!isNew && caseData && (
                <span className="text-[10px] font-code text-muted-foreground flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {new Date(caseData.created_at).toLocaleString()}
                </span>
              )}
            </div>
            <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight font-heading text-foreground mt-0.5">
              {isNew ? 'Create Incident Dossier' : (caseData?.title || `Incident #${id}`)}
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {!isNew && currentUser?.role === 'Admin' && (
            <Button 
              variant="outline" 
              onClick={handleDelete}
              className="border-red-500/30 text-red-600 dark:text-red-400 hover:bg-red-500/10 font-code text-xs uppercase tracking-wider h-9"
            >
              <Trash2 className="h-3.5 w-3.5 mr-1.5" /> Decommission
            </Button>
          )}
          <Button 
            onClick={handleSave} 
            disabled={createMutation.isPending || updateMutation.isPending}
            className="cyber-button h-9 px-4 font-code text-xs tracking-wider uppercase flex items-center gap-2"
          >
            {(createMutation.isPending || updateMutation.isPending) ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Save className="h-3.5 w-3.5" />
            )}
            {isNew ? 'Deploy Dossier' : 'Commit Changes'}
          </Button>
        </div>
      </div>

      {/* Main Tactical Form Card */}
      <div className="tactical-corner glass-panel border border-border/80 p-6 md:p-8 space-y-6">
        <div className="border-b border-border/40 pb-4">
          <div className="flex items-center gap-2 text-foreground font-heading font-semibold text-base">
            <Shield className="w-4 h-4 text-primary" /> Incident Parameters
          </div>
          <p className="text-xs text-muted-foreground font-mono mt-0.5">
            Configure metadata, escalation criteria, and tactical assignment.
          </p>
        </div>

        <div className="space-y-2">
          <Label className="font-code text-xs uppercase tracking-wider text-muted-foreground">
            Incident Designation / Title
          </Label>
          <Input 
            value={title} 
            onChange={(e) => setTitle(e.target.value)} 
            placeholder="e.g. Lateral movement detected across VPC database subnet"
            className="bg-secondary/30 border-border/80 font-sans text-sm focus:border-primary/80"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="space-y-2">
            <Label className="font-code text-xs uppercase tracking-wider text-muted-foreground">
              Threat Severity
            </Label>
            <Select value={severity} onValueChange={(v) => setSeverity(v as any)}>
              <SelectTrigger className="bg-secondary/30 border-border/80 font-code text-xs">
                <SelectValue placeholder="Select severity" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Low">Low - Informational</SelectItem>
                <SelectItem value="Medium">Medium - Suspicious</SelectItem>
                <SelectItem value="High">High - Active Exploit</SelectItem>
                <SelectItem value="Critical">Critical - Subsystem Breach</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {!isNew && (
            <div className="space-y-2">
              <Label className="font-code text-xs uppercase tracking-wider text-muted-foreground">
                Operational Status
              </Label>
              <Select value={status} onValueChange={(v) => setStatus(v as any)}>
                <SelectTrigger className="bg-secondary/30 border-border/80 font-code text-xs">
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Open">Open - Awaiting Triage</SelectItem>
                  <SelectItem value="In Progress">In Progress - Active Response</SelectItem>
                  <SelectItem value="Resolved">Resolved - Mitigated</SelectItem>
                  <SelectItem value="Closed">Closed - Archived</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}

          {!isNew && (
            <div className="space-y-2">
              <Label className="font-code text-xs uppercase tracking-wider text-muted-foreground">
                Lead Investigator
              </Label>
              <div className="flex gap-2">
                <Select value={assigneeId} onValueChange={setAssigneeId}>
                  <SelectTrigger className="bg-secondary/30 border-border/80 font-code text-xs flex-1">
                    <SelectValue placeholder="Select assignee" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="unassigned">Unassigned</SelectItem>
                    {currentUser && <SelectItem value={String(currentUser.id)}>{currentUser.username} (You)</SelectItem>}
                    {caseData?.assignee_id && caseData.assignee_id !== currentUser?.id && (
                      <SelectItem value={String(caseData.assignee_id)}>{caseData.assignee_username}</SelectItem>
                    )}
                  </SelectContent>
                </Select>
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={handleAssignToMe}
                  className="font-code text-xs uppercase tracking-wider border-border/80 shrink-0"
                >
                  <UserCheck className="h-3.5 w-3.5 mr-1" /> Self
                </Button>
              </div>
            </div>
          )}
        </div>

        <div className="space-y-2">
          <Label className="font-code text-xs uppercase tracking-wider text-muted-foreground">
            Incident Brief & Technical Evidence
          </Label>
          <Textarea 
            value={description} 
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Document observed IOCs, compromised hosts, timeline, and mitigation actions taken..."
            className="min-h-[220px] bg-secondary/30 border-border/80 font-mono text-xs leading-relaxed focus:border-primary/80"
          />
        </div>
      </div>
    </div>
  );
}

