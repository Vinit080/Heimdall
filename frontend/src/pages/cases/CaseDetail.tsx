import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useCase, useUpdateCase, useCreateCase, useDeleteCase } from '@/hooks/useCases';
import { useAuthStore } from '@/store/authStore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Loader2, ArrowLeft, Trash2 } from 'lucide-react';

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
      <div className="flex h-[80vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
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
    if (confirm('Are you sure you want to delete this case?')) {
      try {
        await deleteMutation.mutateAsync(parseInt(id as string));
        navigate('/cases');
      } catch (error) {
        console.error('Failed to delete case', error);
        alert('Failed to delete case. Only admins can delete cases.');
      }
    }
  };

  const handleAssignToMe = () => {
    if (currentUser) {
      setAssigneeId(String(currentUser.id));
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500 max-w-4xl mx-auto">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate('/cases')}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h2 className="text-3xl font-bold tracking-tight">
            {isNew ? 'Create New Case' : `Case #${id}`}
          </h2>
        </div>
        <div className="flex items-center gap-2">
          {!isNew && currentUser?.role === 'Admin' && (
            <Button variant="destructive" onClick={handleDelete}>
              <Trash2 className="h-4 w-4 mr-2" /> Delete
            </Button>
          )}
          <Button onClick={handleSave} disabled={createMutation.isPending || updateMutation.isPending}>
            {(createMutation.isPending || updateMutation.isPending) && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Save Case
          </Button>
        </div>
      </div>

      <div className="glass-panel rounded-md border border-border/50 p-6 space-y-6">
        <div className="space-y-2">
          <Label>Title</Label>
          <Input 
            value={title} 
            onChange={(e) => setTitle(e.target.value)} 
            placeholder="e.g., Suspicious Login from Unknown IP"
            className="bg-secondary/50 border-border"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <Label>Severity</Label>
            <Select value={severity} onValueChange={(v) => setSeverity(v as any)}>
              <SelectTrigger className="bg-secondary/50 border-border">
                <SelectValue placeholder="Select severity" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Low">Low</SelectItem>
                <SelectItem value="Medium">Medium</SelectItem>
                <SelectItem value="High">High</SelectItem>
                <SelectItem value="Critical">Critical</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {!isNew && (
            <div className="space-y-2">
              <Label>Status</Label>
              <Select value={status} onValueChange={(v) => setStatus(v as any)}>
                <SelectTrigger className="bg-secondary/50 border-border">
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Open">Open</SelectItem>
                  <SelectItem value="In Progress">In Progress</SelectItem>
                  <SelectItem value="Resolved">Resolved</SelectItem>
                  <SelectItem value="Closed">Closed</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}

          {!isNew && (
            <div className="space-y-2">
              <Label>Assignee</Label>
              <div className="flex gap-2">
                <Select value={assigneeId} onValueChange={setAssigneeId}>
                  <SelectTrigger className="bg-secondary/50 border-border flex-1">
                    <SelectValue placeholder="Select assignee" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="unassigned">Unassigned</SelectItem>
                    {/* In a real app, we would map over a list of users here */}
                    {currentUser && <SelectItem value={String(currentUser.id)}>{currentUser.username} (You)</SelectItem>}
                    {caseData?.assignee_id && caseData.assignee_id !== currentUser?.id && (
                      <SelectItem value={String(caseData.assignee_id)}>{caseData.assignee_username}</SelectItem>
                    )}
                  </SelectContent>
                </Select>
                <Button variant="outline" onClick={handleAssignToMe}>Assign to Me</Button>
              </div>
            </div>
          )}
        </div>

        <div className="space-y-2">
          <Label>Description</Label>
          <Textarea 
            value={description} 
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Detailed description of the incident..."
            className="min-h-[200px] bg-secondary/50 border-border"
          />
        </div>
      </div>
    </div>
  );
}
