import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/services/api';
import { Button } from '@/components/ui/button';
import { ShieldAlert, Users, Activity, Trash2, Shield, User as UserIcon, Server, AlertTriangle, Lock, Smartphone, LogOut, Cpu, HardDrive, Wifi, Plus, Check, CheckSquare, Square, Edit3 } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { Navigate } from 'react-router-dom';
// @ts-ignore
import { QRCodeSVG } from 'qrcode.react';

interface User {
  id: number;
  username: string;
  email: string;
  role: string;
  created_at: string;
  last_login: string | null;
}

interface AuditLog {
  id: number;
  user_id: number | null;
  method: string;
  endpoint: string;
  status_code: number;
  ip_address: string;
  timestamp: string;
}

interface SystemHealth {
  cpu_percent: number;
  memory_percent: number;
  memory_total: number;
  memory_used: number;
  disk_percent: number;
  disk_total: number;
  disk_free: number;
  active_connections: number;
}

interface ErrorLog {
  id: number;
  user_id: number | null;
  endpoint: string | null;
  method: string | null;
  error_message: string;
  traceback_data: string | null;
  ip_address: string | null;
  timestamp: string;
}

interface UserSession {
  id: number;
  user_id: number;
  ip_address: string;
  user_agent: string;
  is_active: boolean;
  created_at: string;
  last_active: string;
}

interface Role {
  id: number;
  name: string;
  description: string;
  is_system: boolean;
  permissions: string[];
  created_at: string;
}

interface Permission {
  id: number;
  slug: string;
  name: string;
  category: string;
  description: string;
}

export default function AdminPanel() {
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const [activeTab, setActiveTab] = useState<'users' | 'roles' | 'audit' | 'health' | 'errors' | 'security'>('users');
  
  // RBAC States
  const [isCreatingRole, setIsCreatingRole] = useState(false);
  const [newRoleName, setNewRoleName] = useState('');
  const [newRoleDesc, setNewRoleDesc] = useState('');
  const [selectedPerms, setSelectedPerms] = useState<string[]>([]);
  const [editingRoleId, setEditingRoleId] = useState<number | null>(null);
  const [editPerms, setEditPerms] = useState<string[]>([]);
  
  // MFA States
  const [mfaSetup, setMfaSetup] = useState<{ secret: string, provisioning_uri: string } | null>(null);
  const [mfaCode, setMfaCode] = useState('');
  const [mfaError, setMfaError] = useState('');

  const { data: users, isLoading: isLoadingUsers } = useQuery<User[]>({
    queryKey: ['adminUsers'],
    queryFn: async () => {
      const res = await api.get('/admin/users');
      return res.data;
    }
  });

  const { data: auditLogs, isLoading: isLoadingLogs } = useQuery<AuditLog[]>({
    queryKey: ['adminAuditLogs'],
    queryFn: async () => {
      const res = await api.get('/admin/audit_logs');
      return res.data;
    }
  });

  const { data: health, isLoading: isLoadingHealth } = useQuery<SystemHealth>({
    queryKey: ['adminSystemHealth'],
    queryFn: async () => {
      const res = await api.get('/admin/system_health');
      return res.data;
    },
    enabled: activeTab === 'health',
    refetchInterval: 5000
  });

  const { data: errorLogs, isLoading: isLoadingErrorLogs } = useQuery<ErrorLog[]>({
    queryKey: ['adminErrorLogs'],
    queryFn: async () => {
      const res = await api.get('/admin/error_logs');
      return res.data;
    },
    enabled: activeTab === 'errors'
  });

  const { data: me } = useQuery({
    queryKey: ['me'],
    queryFn: async () => {
      const res = await api.get('/auth/me');
      return res.data;
    }
  });

  const { data: sessions, isLoading: isLoadingSessions } = useQuery<UserSession[]>({
    queryKey: ['userSessions'],
    queryFn: async () => {
      const res = await api.get('/auth/sessions');
      return res.data;
    },
    enabled: activeTab === 'security'
  });

  const revokeSessionMutation = useMutation({
    mutationFn: async (id: number) => {
      await api.delete(`/auth/sessions/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['userSessions'] });
    }
  });

  const handleSetupMfa = async () => {
    try {
      const res = await api.post('/auth/mfa/setup');
      setMfaSetup(res.data);
    } catch (err: any) {
      setMfaError(err.response?.data?.message || 'Failed to setup MFA');
    }
  };

  const handleVerifyMfa = async () => {
    try {
      await api.post('/auth/mfa/verify', { code: mfaCode });
      setMfaSetup(null);
      queryClient.invalidateQueries({ queryKey: ['me'] });
      alert('MFA successfully enabled!');
    } catch (err: any) {
      setMfaError(err.response?.data?.message || 'Invalid code');
    }
  };

  const updateRoleMutation = useMutation({
    mutationFn: async ({ id, role }: { id: number, role: string }) => {
      await api.put(`/admin/users/${id}/role`, { role });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adminUsers'] });
    }
  });

  const deleteUserMutation = useMutation({
    mutationFn: async (id: number) => {
      await api.delete(`/admin/users/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adminUsers'] });
    }
  });

  const { data: roles = [] } = useQuery<Role[]>({
    queryKey: ['adminRoles'],
    queryFn: async () => (await api.get('/admin/roles')).data
  });

  const { data: permissions = [] } = useQuery<Permission[]>({
    queryKey: ['adminPermissions'],
    queryFn: async () => (await api.get('/admin/permissions')).data
  });

  const createRoleMutation = useMutation({
    mutationFn: async (payload: { name: string; description: string; permissions: string[] }) => {
      return (await api.post('/admin/roles', payload)).data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adminRoles'] });
      setIsCreatingRole(false);
      setNewRoleName('');
      setNewRoleDesc('');
      setSelectedPerms([]);
    }
  });

  const updateRolePermissionsMutation = useMutation({
    mutationFn: async ({ id, permissions, description }: { id: number; permissions?: string[]; description?: string }) => {
      return (await api.put(`/admin/roles/${id}`, { permissions, description })).data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adminRoles'] });
      setEditingRoleId(null);
    }
  });

  const deleteCustomRoleMutation = useMutation({
    mutationFn: async (id: number) => {
      return (await api.delete(`/admin/roles/${id}`)).data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adminRoles'] });
    }
  });

  if (user?.role !== 'Admin') {
    return <Navigate to="/dashboard" replace />;
  }

  const tabs = [
    { id: 'users', label: 'Operator Directory', icon: Users, tag: '// 01 USERS' },
    { id: 'roles', label: 'Supabase RBAC Matrix', icon: Shield, tag: '// 02 RBAC' },
    { id: 'audit', label: 'Audit Trail', icon: Activity, tag: '// 03 AUDIT' },
    { id: 'health', label: 'Telemetry & Health', icon: Server, tag: '// 04 HEALTH' },
    { id: 'errors', label: 'Exception Logs', icon: AlertTriangle, tag: '// 05 ERRORS' },
    { id: 'security', label: 'Security & 2FA', icon: Lock, tag: '// 06 SEC' },
  ] as const;

  return (
    <div className="space-y-6 max-w-7xl mx-auto animate-in fade-in duration-300">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 border-b border-border/60 pb-5">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[10px] font-code font-bold uppercase tracking-widest text-primary px-1.5 py-0.5 bg-primary/10 border border-primary/20 rounded">
              SECTOR 00 // ROOT
            </span>
            <span className="text-[11px] font-code text-muted-foreground uppercase tracking-widest">
              SECURITY OPERATIONS COMMAND
            </span>
          </div>
          <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight font-heading text-foreground uppercase">
            System Governance Panel
          </h2>
          <p className="text-muted-foreground text-xs font-mono mt-1">
            Manage operator clearances, inspect immutable audit logs, and monitor core infrastructure health.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="tactical-corner glass-panel px-3.5 py-2 flex items-center gap-3 border-border/80">
            <div>
              <div className="text-[9px] font-code uppercase tracking-widest text-muted-foreground">Admin Clearance</div>
              <div className="text-xs font-bold font-code text-primary uppercase">ROOT // LEVEL-IV</div>
            </div>
            <ShieldAlert className="w-4 h-4 text-primary" />
          </div>
        </div>
      </div>

      {/* Navigation Subsystem Selector */}
      <div className="flex flex-wrap gap-2 border-b border-border/60 pb-3">
        {tabs.map(tab => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-3.5 py-2 text-xs font-code uppercase tracking-wider border transition-all ${
                isActive
                  ? 'bg-primary/10 border-primary text-primary font-bold shadow-sm'
                  : 'bg-secondary/20 dark:bg-secondary/10 border-border/60 text-muted-foreground hover:text-foreground hover:bg-secondary/30'
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Users Tab */}
      {activeTab === 'users' && (
        <div className="tactical-corner glass-panel overflow-hidden border border-border/80 flex flex-col">
          <div className="p-3.5 border-b border-border/60 bg-secondary/30 dark:bg-secondary/15 flex justify-between items-center">
            <h3 className="text-xs font-bold font-code uppercase tracking-widest text-foreground">
              Enterprise Operators & Roles
            </h3>
            <span className="text-[11px] font-code text-muted-foreground">{users?.length || 0} operators active</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap font-mono text-xs">
              <thead className="bg-secondary/20 dark:bg-secondary/10 border-b border-border/60 text-[11px] uppercase tracking-widest text-muted-foreground font-code">
                <tr>
                  <th className="py-2.5 px-4 font-medium">Operator ID</th>
                  <th className="py-2.5 px-4 font-medium">Enterprise Email</th>
                  <th className="py-2.5 px-4 font-medium">Security Role</th>
                  <th className="py-2.5 px-4 font-medium">Commissioned</th>
                  <th className="py-2.5 px-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40">
                {isLoadingUsers ? (
                  <tr><td colSpan={5} className="py-8 text-center text-muted-foreground font-code">Loading user records...</td></tr>
                ) : users?.map(u => (
                  <tr key={u.id} className="hover:bg-secondary/20 transition-colors">
                    <td className="py-3 px-4 font-medium flex items-center gap-2 text-foreground">
                      {u.role === 'Admin' ? (
                        <Shield className="h-4 w-4 text-primary" />
                      ) : (
                        <UserIcon className="h-4 w-4 text-muted-foreground" />
                      )}
                      <span className="font-semibold">{u.username}</span>
                    </td>
                    <td className="py-3 px-4 text-muted-foreground">{u.email}</td>
                    <td className="py-3 px-4">
                      <select 
                        className="bg-secondary/30 dark:bg-secondary/15 border border-border/80 text-xs rounded px-2 py-1 font-mono text-foreground focus:outline-none focus:border-primary/80"
                        value={u.role}
                        onChange={(e) => updateRoleMutation.mutate({ id: u.id, role: e.target.value })}
                        disabled={user.id === u.id}
                      >
                        {roles.length > 0 ? (
                          roles.map(r => (
                            <option key={r.id} value={r.name} className="bg-background">{r.name}</option>
                          ))
                        ) : (
                          <>
                            <option value="User" className="bg-background">User</option>
                            <option value="Security Analyst" className="bg-background">Security Analyst</option>
                            <option value="Admin" className="bg-background">Admin</option>
                          </>
                        )}
                      </select>
                    </td>
                    <td className="py-3 px-4 text-muted-foreground">
                      {new Date(u.created_at).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        className="text-red-500 hover:text-red-600 hover:bg-red-500/10 h-7 text-xs font-code uppercase"
                        disabled={user.id === u.id}
                        onClick={() => {
                          if (window.confirm(`Permanently decommission operator ${u.username}?`)) {
                            deleteUserMutation.mutate(u.id);
                          }
                        }}
                      >
                        <Trash2 className="h-3.5 w-3.5 mr-1" /> Decommission
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Supabase RBAC Matrix Tab */}
      {activeTab === 'roles' && (
        <div className="space-y-6">
          {/* Top RBAC Stats & Controls */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h3 className="text-sm font-bold font-code uppercase tracking-wider text-foreground flex items-center gap-2">
                <Shield className="w-4 h-4 text-cyan-400" />
                Supabase Dynamic RBAC Registry
              </h3>
              <p className="text-xs text-muted-foreground font-mono mt-0.5">
                Roles and granular permissions stored and enforced in Supabase PostgreSQL.
              </p>
            </div>
            <Button
              onClick={() => {
                setIsCreatingRole(true);
                setSelectedPerms([]);
                setNewRoleName('');
                setNewRoleDesc('');
              }}
              className="bg-primary/90 hover:bg-primary text-primary-foreground text-xs font-code uppercase flex items-center gap-1.5 h-8"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create Custom Role</span>
            </Button>
          </div>

          {/* Create Custom Role Drawer / Card */}
          {isCreatingRole && (
            <div className="tactical-corner glass-panel p-5 border border-primary/40 bg-secondary/15 space-y-4 animate-in fade-in">
              <div className="flex items-center justify-between pb-3 border-b border-border/60">
                <h4 className="text-xs font-bold font-code uppercase text-primary tracking-wider flex items-center gap-2">
                  <Plus className="w-4 h-4 text-primary" />
                  Define New Enterprise Role
                </h4>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsCreatingRole(false)}
                  className="h-6 text-xs text-muted-foreground hover:text-foreground"
                >
                  Cancel
                </Button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-code uppercase text-muted-foreground mb-1">
                    Role Title *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Incident Lead Investigator"
                    value={newRoleName}
                    onChange={(e) => setNewRoleName(e.target.value)}
                    className="w-full px-3 py-1.5 bg-background border border-border/80 rounded text-xs font-mono text-foreground focus:border-primary outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-code uppercase text-muted-foreground mb-1">
                    Description
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Authorized to quarantine hosts and triage cases"
                    value={newRoleDesc}
                    onChange={(e) => setNewRoleDesc(e.target.value)}
                    className="w-full px-3 py-1.5 bg-background border border-border/80 rounded text-xs font-mono text-foreground focus:border-primary outline-none"
                  />
                </div>
              </div>

              {/* Permission Checkbox Selector grouped by Category */}
              <div>
                <label className="block text-[11px] font-code uppercase text-muted-foreground mb-2">
                  Assign Granular Clearances ({selectedPerms.length} selected)
                </label>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-60 overflow-y-auto p-3 bg-background/50 rounded border border-border/60">
                  {permissions.map((p) => {
                    const isChecked = selectedPerms.includes(p.slug);
                    return (
                      <div
                        key={p.id}
                        onClick={() => {
                          setSelectedPerms((prev) =>
                            isChecked ? prev.filter((s) => s !== p.slug) : [...prev, p.slug]
                          );
                        }}
                        className={`p-2.5 rounded border text-xs cursor-pointer transition-all flex items-start gap-2.5 ${
                          isChecked
                            ? 'bg-primary/10 border-primary/50 text-foreground'
                            : 'bg-secondary/10 border-border/40 text-muted-foreground hover:border-border'
                        }`}
                      >
                        {isChecked ? (
                          <CheckSquare className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                        ) : (
                          <Square className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" />
                        )}
                        <div>
                          <div className="font-code font-bold text-xs">{p.name}</div>
                          <div className="text-[10px] text-muted-foreground font-mono">{p.description}</div>
                          <span className="text-[9px] font-mono text-primary/80 mt-1 block">
                            [{p.slug}]
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setIsCreatingRole(false)}
                  className="text-xs font-code uppercase h-8"
                >
                  Cancel
                </Button>
                <Button
                  size="sm"
                  disabled={!newRoleName.trim() || createRoleMutation.isPending}
                  onClick={() =>
                    createRoleMutation.mutate({
                      name: newRoleName.trim(),
                      description: newRoleDesc.trim(),
                      permissions: selectedPerms,
                    })
                  }
                  className="bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-code uppercase h-8"
                >
                  {createRoleMutation.isPending ? 'Saving...' : 'Deploy Role to Supabase'}
                </Button>
              </div>
            </div>
          )}

          {/* Roles List Table */}
          <div className="tactical-corner glass-panel overflow-hidden border border-border/80 flex flex-col">
            <div className="p-3.5 border-b border-border/60 bg-secondary/30 dark:bg-secondary/15 flex justify-between items-center">
              <span className="text-xs font-bold font-code uppercase tracking-widest text-foreground">
                Configured Clearances ({roles.length} Roles)
              </span>
              <span className="text-[11px] font-code text-muted-foreground">Postgres Table: public.roles</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm font-mono text-xs">
                <thead className="bg-secondary/20 dark:bg-secondary/10 border-b border-border/60 text-[11px] uppercase tracking-widest text-muted-foreground font-code">
                  <tr>
                    <th className="py-2.5 px-4 font-medium">Role Identifier</th>
                    <th className="py-2.5 px-4 font-medium">Scope Description</th>
                    <th className="py-2.5 px-4 font-medium">Clearances</th>
                    <th className="py-2.5 px-4 font-medium">Type</th>
                    <th className="py-2.5 px-4 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/40">
                  {roles.map((r) => {
                    const isEditing = editingRoleId === r.id;
                    return (
                      <tr key={r.id} className="hover:bg-secondary/20 transition-colors">
                        <td className="py-3 px-4 font-code font-bold text-foreground">
                          {r.name}
                        </td>
                        <td className="py-3 px-4 text-muted-foreground text-xs max-w-xs truncate">
                          {r.description || 'No description provided'}
                        </td>
                        <td className="py-3 px-4">
                          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-primary/10 text-primary border border-primary/20 text-[11px] font-mono">
                            <Shield className="w-3 h-3" />
                            {r.permissions.length} Permissions
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          {r.is_system ? (
                            <span className="text-[10px] uppercase font-code tracking-wider px-2 py-0.5 rounded bg-cyan-950/60 text-cyan-400 border border-cyan-800">
                              System Core
                            </span>
                          ) : (
                            <span className="text-[10px] uppercase font-code tracking-wider px-2 py-0.5 rounded bg-emerald-950/60 text-emerald-400 border border-emerald-800">
                              Custom Role
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right space-x-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 text-xs font-code uppercase text-primary hover:bg-primary/10"
                            onClick={() => {
                              if (isEditing) {
                                setEditingRoleId(null);
                              } else {
                                setEditingRoleId(r.id);
                                setEditPerms(r.permissions);
                              }
                            }}
                          >
                            <Edit3 className="w-3.5 h-3.5 mr-1" />
                            {isEditing ? 'Close' : 'Edit'}
                          </Button>
                          {!r.is_system && (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-red-500 hover:text-red-600 hover:bg-red-500/10 h-7 text-xs font-code uppercase"
                              onClick={() => {
                                if (window.confirm(`Delete custom role '${r.name}'?`)) {
                                  deleteCustomRoleMutation.mutate(r.id);
                                }
                              }}
                            >
                              <Trash2 className="w-3.5 h-3.5 mr-1" /> Delete
                            </Button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* In-place Permissions Editor when a role is expanded */}
            {editingRoleId && (
              <div className="p-4 bg-secondary/15 border-t border-border/80 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold font-code uppercase text-foreground">
                    Modifying Clearances for:{' '}
                    <span className="text-primary font-bold">
                      {roles.find((r) => r.id === editingRoleId)?.name}
                    </span>
                  </h4>
                  <div className="flex gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setEditingRoleId(null)}
                      className="h-7 text-xs font-code uppercase"
                    >
                      Cancel
                    </Button>
                    <Button
                      size="sm"
                      onClick={() =>
                        updateRolePermissionsMutation.mutate({
                          id: editingRoleId,
                          permissions: editPerms,
                        })
                      }
                      disabled={updateRolePermissionsMutation.isPending}
                      className="h-7 text-xs font-code uppercase bg-primary text-primary-foreground"
                    >
                      {updateRolePermissionsMutation.isPending ? 'Saving...' : 'Commit Changes to Supabase'}
                    </Button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 max-h-60 overflow-y-auto p-2 bg-background/60 rounded border border-border/60">
                  {permissions.map((p) => {
                    const isSelected = editPerms.includes(p.slug);
                    return (
                      <div
                        key={p.id}
                        onClick={() => {
                          setEditPerms((prev) =>
                            isSelected ? prev.filter((s) => s !== p.slug) : [...prev, p.slug]
                          );
                        }}
                        className={`p-2 rounded border text-xs cursor-pointer transition-all flex items-center justify-between ${
                          isSelected
                            ? 'bg-primary/10 border-primary/50 text-foreground'
                            : 'bg-secondary/10 border-border/40 text-muted-foreground'
                        }`}
                      >
                        <span className="font-code text-xs">{p.name}</span>
                        {isSelected ? (
                          <Check className="w-3.5 h-3.5 text-primary" />
                        ) : (
                          <Plus className="w-3.5 h-3.5 text-muted-foreground" />
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Audit Log Tab */}
      {activeTab === 'audit' && (
        <div className="tactical-corner glass-panel overflow-hidden border border-border/80 flex flex-col">
          <div className="p-3.5 border-b border-border/60 bg-secondary/30 dark:bg-secondary/15 flex justify-between items-center">
            <h3 className="text-xs font-bold font-code uppercase tracking-widest text-foreground">
              Immutable Security Audit Stream
            </h3>
            <span className="text-[11px] font-code text-muted-foreground">Recent 100 API Invocations</span>
          </div>
          <div className="overflow-x-auto max-h-[600px] overflow-y-auto scrollbar-thin">
            <table className="w-full text-left text-sm whitespace-nowrap font-mono text-xs">
              <thead className="bg-secondary/20 dark:bg-secondary/10 border-b border-border/60 text-[11px] uppercase tracking-widest text-muted-foreground font-code sticky top-0 bg-background/90 backdrop-blur-md">
                <tr>
                  <th className="py-2.5 px-4 font-medium">Timestamp</th>
                  <th className="py-2.5 px-4 font-medium">Operator</th>
                  <th className="py-2.5 px-4 font-medium">IP Address</th>
                  <th className="py-2.5 px-4 font-medium">Method</th>
                  <th className="py-2.5 px-4 font-medium">Route</th>
                  <th className="py-2.5 px-4 font-medium text-right">Code</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40">
                {isLoadingLogs ? (
                  <tr><td colSpan={6} className="py-8 text-center text-muted-foreground font-code">Loading audit trail...</td></tr>
                ) : auditLogs?.map(log => (
                  <tr key={log.id} className="hover:bg-secondary/20 transition-colors">
                    <td className="py-2 px-4 text-muted-foreground">
                      {new Date(log.timestamp).toLocaleString()}
                    </td>
                    <td className="py-2 px-4 text-foreground font-medium">{log.user_id ? `User #${log.user_id}` : 'Anonymous'}</td>
                    <td className="py-2 px-4 text-muted-foreground">{log.ip_address}</td>
                    <td className="py-2 px-4">
                      <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold border ${
                        log.method === 'GET' ? 'text-sky-600 dark:text-sky-400 bg-sky-500/10 border-sky-500/30' : 
                        log.method === 'POST' ? 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/30' : 
                        log.method === 'DELETE' ? 'text-red-600 dark:text-red-400 bg-red-500/10 border-red-500/30' : 
                        'text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/30'
                      }`}>
                        {log.method}
                      </span>
                    </td>
                    <td className="py-2 px-4 text-foreground/80">{log.endpoint}</td>
                    <td className="py-2 px-4 text-right">
                      <span className={`font-bold text-[11px] ${
                        log.status_code < 400 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'
                      }`}>
                        {log.status_code}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* System Health Tab */}
      {activeTab === 'health' && (
        <div className="tactical-corner glass-panel border border-border/80 p-6 space-y-6">
          <div className="flex items-center justify-between border-b border-border/40 pb-3">
            <div>
              <h3 className="text-xs font-bold font-code uppercase tracking-widest text-foreground">
                Core Telemetry & Resource Allotment
              </h3>
              <p className="text-[11px] text-muted-foreground font-mono mt-0.5">Live hardware metrics refreshed every 5000ms.</p>
            </div>
            <span className="flex items-center gap-1.5 text-[10px] font-code uppercase text-emerald-600 dark:text-emerald-400 font-bold bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 rounded">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              ENGINE HEALTHY
            </span>
          </div>

          {isLoadingHealth ? (
            <p className="text-muted-foreground font-code text-xs py-8 text-center">Polling host kernel telemetry...</p>
          ) : health ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-4 bg-secondary/20 dark:bg-secondary/10 border border-border/60">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] uppercase tracking-widest font-code text-muted-foreground flex items-center gap-1.5">
                    <Cpu className="w-3.5 h-3.5 text-primary" /> CPU Core Load
                  </span>
                </div>
                <div className="text-3xl font-extrabold font-code text-foreground">{health.cpu_percent.toFixed(1)}%</div>
                <div className="h-1.5 w-full bg-slate-200 dark:bg-white/10 mt-3 overflow-hidden">
                  <div className="h-full bg-primary" style={{ width: `${health.cpu_percent}%` }} />
                </div>
              </div>

              <div className="p-4 bg-secondary/20 dark:bg-secondary/10 border border-border/60">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] uppercase tracking-widest font-code text-muted-foreground flex items-center gap-1.5">
                    <Activity className="w-3.5 h-3.5 text-sky-500" /> RAM Memory
                  </span>
                </div>
                <div className="text-3xl font-extrabold font-code text-foreground">{health.memory_percent.toFixed(1)}%</div>
                <div className="h-1.5 w-full bg-slate-200 dark:bg-white/10 mt-3 overflow-hidden">
                  <div className="h-full bg-sky-500" style={{ width: `${health.memory_percent}%` }} />
                </div>
                <p className="text-[10px] text-muted-foreground mt-2 font-mono">
                  {(health.memory_used / 1024 / 1024 / 1024).toFixed(2)} GB / {(health.memory_total / 1024 / 1024 / 1024).toFixed(2)} GB
                </p>
              </div>

              <div className="p-4 bg-secondary/20 dark:bg-secondary/10 border border-border/60">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] uppercase tracking-widest font-code text-muted-foreground flex items-center gap-1.5">
                    <HardDrive className="w-3.5 h-3.5 text-emerald-500" /> Disk Storage
                  </span>
                </div>
                <div className="text-3xl font-extrabold font-code text-foreground">{health.disk_percent.toFixed(1)}%</div>
                <div className="h-1.5 w-full bg-slate-200 dark:bg-white/10 mt-3 overflow-hidden">
                  <div className="h-full bg-emerald-500" style={{ width: `${health.disk_percent}%` }} />
                </div>
                <p className="text-[10px] text-muted-foreground mt-2 font-mono">
                  {(health.disk_free / 1024 / 1024 / 1024).toFixed(2)} GB Free
                </p>
              </div>

              <div className="p-4 bg-secondary/20 dark:bg-secondary/10 border border-border/60">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] uppercase tracking-widest font-code text-muted-foreground flex items-center gap-1.5">
                    <Wifi className="w-3.5 h-3.5 text-amber-500" /> Active Sockets
                  </span>
                </div>
                <div className="text-3xl font-extrabold font-code text-foreground">{health.active_connections}</div>
                <p className="text-[10px] text-muted-foreground mt-4 font-mono">
                  Network Ingress / Egress Ports
                </p>
              </div>
            </div>
          ) : (
            <p className="text-red-500 font-mono text-xs">Failed to communicate with host telemetry daemon.</p>
          )}
        </div>
      )}

      {/* Errors Tab */}
      {activeTab === 'errors' && (
        <div className="tactical-corner glass-panel overflow-hidden border border-border/80 flex flex-col">
          <div className="p-3.5 border-b border-border/60 bg-red-500/10 flex justify-between items-center">
            <h3 className="text-xs font-bold text-red-600 dark:text-red-400 flex items-center gap-2 font-code uppercase tracking-widest">
              <AlertTriangle className="h-4 w-4" /> Production Exception Traceback
            </h3>
          </div>
          <div className="overflow-x-auto max-h-[600px] overflow-y-auto scrollbar-thin">
            <table className="w-full text-left text-sm whitespace-nowrap font-mono text-xs">
              <thead className="bg-secondary/20 dark:bg-secondary/10 border-b border-border/60 text-[11px] uppercase tracking-widest text-muted-foreground font-code sticky top-0 bg-background/90 backdrop-blur-md">
                <tr>
                  <th className="py-2.5 px-4 font-medium">Timestamp</th>
                  <th className="py-2.5 px-4 font-medium">User Context</th>
                  <th className="py-2.5 px-4 font-medium">Target Route</th>
                  <th className="py-2.5 px-4 font-medium">Exception Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40">
                {isLoadingErrorLogs ? (
                  <tr><td colSpan={4} className="py-8 text-center text-muted-foreground font-code">Querying exception stream...</td></tr>
                ) : errorLogs?.length === 0 ? (
                  <tr><td colSpan={4} className="py-8 text-center text-emerald-600 dark:text-emerald-400 font-code">Zero runtime exceptions recorded in buffer.</td></tr>
                ) : errorLogs?.map(log => (
                  <tr key={log.id} className="hover:bg-secondary/20 transition-colors">
                    <td className="py-3 px-4 text-muted-foreground align-top">
                      {new Date(log.timestamp).toLocaleString()}
                    </td>
                    <td className="py-3 px-4 align-top">
                      {log.user_id ? <span className="text-primary font-bold">User #{log.user_id}</span> : 'Anonymous'}
                      <div className="text-[10px] text-muted-foreground">{log.ip_address}</div>
                    </td>
                    <td className="py-3 px-4 align-top">
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-secondary border border-border/60">
                        {log.method}
                      </span>
                      <div className="mt-1 font-mono text-[11px] text-foreground/80">{log.endpoint}</div>
                    </td>
                    <td className="py-3 px-4 align-top max-w-md whitespace-normal">
                      <div className="font-semibold text-red-600 dark:text-red-400 mb-1">{log.error_message}</div>
                      {log.traceback_data && (
                        <details className="cursor-pointer">
                          <summary className="text-[11px] text-muted-foreground hover:text-primary">Inspect Stack Trace</summary>
                          <pre className="mt-2 p-2.5 bg-background border border-border/60 text-[11px] font-mono overflow-x-auto text-red-600 dark:text-red-300">
                            {log.traceback_data}
                          </pre>
                        </details>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Security Tab */}
      {activeTab === 'security' && (
        <div className="space-y-6">
          <div className="tactical-corner glass-panel p-6 border border-border/80">
            <h3 className="text-xs font-bold font-code uppercase tracking-widest flex items-center gap-2 mb-4 border-b border-border/40 pb-2 text-foreground">
              <Lock className="h-4 w-4 text-primary" /> Two-Factor Authentication (TOTP / MFA)
            </h3>
            {me?.totp_enabled ? (
              <div className="text-emerald-600 dark:text-emerald-400 font-mono text-xs flex items-center gap-2">
                ✓ Two-Factor TOTP authentication is enforced for this root operator account.
              </div>
            ) : (
              <div>
                <p className="text-xs text-muted-foreground font-mono mb-4">
                  Harden your operator profile with time-based cryptographic one-time passwords.
                </p>
                {!mfaSetup ? (
                  <Button onClick={handleSetupMfa} className="cyber-button h-8 text-xs font-code uppercase">
                    Initialize 2FA Secret
                  </Button>
                ) : (
                  <div className="space-y-4 max-w-sm">
                    <p className="text-xs font-mono font-medium">1. Scan cryptographic QR matrix in authenticator app</p>
                    <div className="bg-white p-3 inline-block rounded border border-border/60">
                      <QRCodeSVG value={mfaSetup.provisioning_uri} size={140} />
                    </div>
                    <p className="text-xs font-mono font-medium mt-3">2. Submit current 6-digit TOTP token</p>
                    <input 
                      type="text" 
                      className="w-full px-3 py-2 bg-secondary/30 dark:bg-secondary/15 border border-border/80 text-foreground font-mono text-center tracking-[0.5em] text-sm focus:outline-none focus:border-primary/80"
                      placeholder="000000"
                      value={mfaCode}
                      onChange={e => setMfaCode(e.target.value)}
                    />
                    {mfaError && <p className="text-red-500 text-xs font-mono">{mfaError}</p>}
                    <Button onClick={handleVerifyMfa} className="cyber-button w-full h-8 text-xs font-code uppercase">
                      Confirm & Enforce 2FA
                    </Button>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="tactical-corner glass-panel overflow-hidden border border-border/80">
            <div className="p-3.5 border-b border-border/60 bg-secondary/30 dark:bg-secondary/15 flex justify-between items-center">
              <h3 className="text-xs font-bold font-code uppercase tracking-widest flex items-center gap-2 text-foreground">
                <Smartphone className="h-4 w-4 text-primary" /> Active Operator Sessions
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm whitespace-nowrap font-mono text-xs">
                <thead className="bg-secondary/20 dark:bg-secondary/10 border-b border-border/60 text-[11px] uppercase tracking-widest text-muted-foreground font-code">
                  <tr>
                    <th className="py-2.5 px-4 font-medium">Ingress IP</th>
                    <th className="py-2.5 px-4 font-medium">User Agent Platform</th>
                    <th className="py-2.5 px-4 font-medium">Last Ping</th>
                    <th className="py-2.5 px-4 font-medium">State</th>
                    <th className="py-2.5 px-4 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/40">
                  {isLoadingSessions ? (
                    <tr><td colSpan={5} className="py-8 text-center text-muted-foreground font-code">Querying active sessions...</td></tr>
                  ) : sessions?.map(s => (
                    <tr key={s.id} className="hover:bg-secondary/20 transition-colors">
                      <td className="py-3 px-4 text-foreground">{s.ip_address}</td>
                      <td className="py-3 px-4 max-w-xs truncate text-muted-foreground" title={s.user_agent}>{s.user_agent}</td>
                      <td className="py-3 px-4 text-muted-foreground">
                        {new Date(s.last_active).toLocaleString()}
                      </td>
                      <td className="py-3 px-4">
                        {s.is_active ? (
                          <span className="text-emerald-600 dark:text-emerald-400 font-bold text-[10px] uppercase bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 rounded">
                            ACTIVE
                          </span>
                        ) : (
                          <span className="text-red-600 dark:text-red-400 font-bold text-[10px] uppercase bg-red-500/10 border border-red-500/30 px-2 py-0.5 rounded">
                            REVOKED
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        {s.is_active && (
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            className="text-red-500 hover:text-red-600 hover:bg-red-500/10 h-7 text-xs font-code uppercase"
                            onClick={() => {
                              if (window.confirm('Terminate and invalidate this remote session immediately?')) {
                                revokeSessionMutation.mutate(s.id);
                              }
                            }}
                          >
                            <LogOut className="h-3.5 w-3.5 mr-1" /> Terminate
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

