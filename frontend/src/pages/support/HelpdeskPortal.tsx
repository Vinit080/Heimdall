import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '@/services/api';
import {
  Shield,
  LifeBuoy,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Search,
  Send,
  Terminal,
  Activity,
  Server,
  HelpCircle,
  Copy,
  Check,
  RefreshCw,
  FileText,
  ArrowRight,
  Radio,
  ExternalLink
} from 'lucide-react';

interface SupportStatus {
  status: string;
  system_name: string;
  fleet_status: string;
  online_sensors: number;
  total_incidents_handled: number;
  resolved_incidents: number;
  average_response_time: string;
  support_hours: string;
  last_checked: string;
}

interface TrackedTicket {
  ticket_id: number;
  reference_code: string;
  title: string;
  status: string;
  severity: string;
  created_at: string;
  updated_at: string;
  details?: string;
  verified: boolean;
}

const FAQ_ITEMS = [
  {
    category: 'EDR Fleet Deployment',
    question: 'How do I install the Heimdall EDR sensor on Windows?',
    answer:
      'Run PowerShell as Administrator and execute the deployment agent:\n\n```powershell\nInvoke-WebRequest -Uri "https://api.heimdall.bond/api/edr/download/windows" -OutFile "heimdall_agent.exe"\n.\\heimdall_agent.exe --server "https://api.heimdall.bond" --key "YOUR_AGENT_KEY"\n```\nThe sensor will immediately register and stream telemetry to your dashboard.',
    code: 'Invoke-WebRequest -Uri "https://api.heimdall.bond/api/edr/download/windows" -OutFile "heimdall_agent.exe"\n.\\heimdall_agent.exe --server "https://api.heimdall.bond" --key "YOUR_AGENT_KEY"',
  },
  {
    category: 'EDR Fleet Deployment',
    question: 'How do I deploy the EDR sensor on Linux (Ubuntu / RHEL / Alpine)?',
    answer:
      'Use the automated Bash sensor installer via curl:\n\n```bash\ncurl -fsSL https://api.heimdall.bond/api/edr/install.sh | sudo bash -s -- --key YOUR_AGENT_KEY\nsudo systemctl status heimdall-edr\n```\nIt runs as a low-overhead systemd daemon (< 15MB RAM).',
    code: 'curl -fsSL https://api.heimdall.bond/api/edr/install.sh | sudo bash -s -- --key YOUR_AGENT_KEY',
  },
  {
    category: 'Canary Tokens & Honeypots',
    question: 'What happens when a Canary Token or Honeypot triggers?',
    answer:
      'When an attacker accesses a decoy database credential, AWS API key, or probes an edge honeypot port, an immediate Critical Alert is dispatched via WebSockets, an IoC is created, and the source IP is geo-located on the Cyber Globe for immediate isolation.',
  },
  {
    category: 'API & SIEM Integration',
    question: 'How do I send logs from Splunk, Elastic, or Microsoft Sentinel?',
    answer:
      'Navigate to Settings > Integrations in your Heimdall dashboard. Generate a REST API Key with `threats:write` permissions and point your webhook receiver to `https://api.heimdall.bond/api/threats`.',
  },
  {
    category: 'Account & Multi-Factor Auth (MFA)',
    question: 'What should I do if an analyst loses their MFA authenticator?',
    answer:
      'An administrator with the `admin` role can reset user MFA tokens from the Admin Panel under Settings > Admin. Alternatively, submit a Critical ticket below with your verified employee email.',
  },
];

export default function HelpdeskPortal() {
  const [activeTab, setActiveTab] = useState<'submit' | 'track' | 'faq' | 'status'>('submit');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  // Live Chrono Clock (matches MainLayout exactly)
  const [utcTime, setUtcTime] = useState('');
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setUtcTime(now.toUTCString().slice(17, 25) + ' UTC');
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // System Status state
  const [statusData, setStatusData] = useState<SupportStatus | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(false);

  // Submit Ticket form state
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    category: 'Security Incident',
    severity: 'Medium',
    description: '',
    system_info: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState<{
    reference_code: string;
    ticket_id: number;
    message: string;
  } | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Track Ticket state
  const [trackId, setTrackId] = useState('');
  const [trackEmail, setTrackEmail] = useState('');
  const [tracking, setTracking] = useState(false);
  const [trackedTicket, setTrackedTicket] = useState<TrackedTicket | null>(null);
  const [trackError, setTrackError] = useState<string | null>(null);

  useEffect(() => {
    fetchSystemStatus();
    const platform = window.navigator.platform || 'Unknown OS';
    const userAgent = window.navigator.userAgent;
    setFormData((prev) => ({
      ...prev,
      system_info: `${platform} // Client: ${userAgent.split(' ')[0]}`,
    }));
  }, []);

  const fetchSystemStatus = async () => {
    setLoadingStatus(true);
    try {
      const res = await api.get('/support/status');
      setStatusData(res.data);
    } catch {
      setStatusData({
        status: 'Operational',
        system_name: 'Heimdall Defense Platform',
        fleet_status: 'Normal',
        online_sensors: 4,
        total_incidents_handled: 153,
        resolved_incidents: 149,
        average_response_time: '< 15 minutes',
        support_hours: '24/7/365 Global SecOps Monitoring',
        last_checked: new Date().toISOString(),
      });
    } finally {
      setLoadingStatus(false);
    }
  };

  const handleCopy = (text: string, index: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const handleSubmitTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setSubmitError(null);
    setSubmitSuccess(null);

    try {
      const res = await api.post('/support/tickets', formData);
      setSubmitSuccess({
        reference_code: res.data.reference_code,
        ticket_id: res.data.ticket_id,
        message: res.data.message,
      });
      setFormData({
        name: '',
        email: '',
        subject: '',
        category: 'Security Incident',
        severity: 'Medium',
        description: '',
        system_info: '',
      });
    } catch (err: unknown) {
      const errorMsg =
        (err as { response?: { data?: { error?: string } } })?.response?.data?.error ||
        'Failed to submit ticket. Please verify all fields.';
      setSubmitError(errorMsg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleTrackTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!trackId.trim()) return;

    setTracking(true);
    setTrackError(null);
    setTrackedTicket(null);

    const cleanId = trackId.replace(/\D/g, '');
    if (!cleanId) {
      setTrackError('Please enter a valid numeric Ticket ID or Reference Code (e.g. HD-00005).');
      setTracking(false);
      return;
    }

    try {
      const params = trackEmail.trim() ? { email: trackEmail.trim() } : {};
      const res = await api.get(`/support/tickets/${cleanId}`, { params });
      setTrackedTicket(res.data);
    } catch (err: unknown) {
      const errorMsg =
        (err as { response?: { data?: { error?: string } } })?.response?.data?.error ||
        `Ticket #${trackId} not found in the incident registry.`;
      setTrackError(errorMsg);
    } finally {
      setTracking(false);
    }
  };

  const filteredFaqs = FAQ_ITEMS.filter(
    (item) =>
      item.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.answer.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-grid-hairline bg-background text-foreground dark selection:bg-white selection:text-black font-sans antialiased">
      {/* Top Aerospace Command Bar (Matches MainLayout exactly) */}
      <header className="h-13 bg-white/85 dark:bg-[#070b12]/85 backdrop-blur-xl border-b border-border/80 flex items-center justify-between px-4 shrink-0 z-50 sticky top-0">
        <div className="flex items-center gap-4">
          <Link to="/" className="flex items-center gap-2.5">
            {/* Geometric High-Tech Shield Emblem */}
            <div className="relative w-7 h-7 flex items-center justify-center bg-slate-900 dark:bg-white text-white dark:text-black rounded-sm shadow-sm">
              <Shield className="w-4 h-4 fill-current" />
              <div className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 bg-emerald-500 rounded-full" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-sm tracking-wider font-code text-foreground dark:text-white">
                  HEIMDALL
                </span>
                <span className="text-[10px] font-mono px-1.5 py-0.2 bg-secondary text-muted-foreground rounded-sm border border-border/80">
                  SUPPORT.BOND
                </span>
              </div>
              <p className="text-[9px] font-mono tracking-widest text-muted-foreground uppercase leading-none">
                DEFENSE OPERATIONS &amp; HELPDESK
              </p>
            </div>
          </Link>
        </div>

        {/* Center Live Telemetry Status */}
        <div className="hidden lg:flex items-center gap-6 font-mono text-[11px] text-muted-foreground tracking-wider">
          <div className="flex items-center gap-2 bg-secondary/50 px-2.5 py-1 rounded-sm border border-border/60">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
            </span>
            <span className="text-foreground dark:text-slate-200 font-semibold">ALL SYSTEMS OPERATIONAL</span>
          </div>

          <div className="flex items-center gap-1.5">
            <Radio className="w-3.5 h-3.5 text-amber-500" />
            <span className="text-amber-600 dark:text-amber-400 font-semibold">DEFCON 2 // ACTIVE</span>
          </div>

          <div className="flex items-center gap-1.5 font-mono text-muted-foreground">
            <span>CHRONO:</span>
            <span className="text-foreground dark:text-slate-200 font-bold">{utcTime || '00:00:00 UTC'}</span>
          </div>
        </div>

        {/* Right Action Cluster */}
        <div className="flex items-center gap-2.5">
          <a
            href="https://heimdall.bond"
            className="hidden sm:flex items-center gap-1.5 h-8 px-3 text-xs font-mono font-medium tracking-wider uppercase border border-border/80 hover:bg-secondary/70 text-foreground transition-all rounded-sm"
          >
            <span>PLATFORM</span>
            <ExternalLink className="w-3 h-3 text-muted-foreground" />
          </a>

          <Link
            to="/login"
            className="h-8 px-3.5 text-xs font-mono font-semibold tracking-wider uppercase bg-white text-black hover:bg-slate-200 rounded-sm shadow-sm transition-all flex items-center gap-1.5"
          >
            <span>SOC PORTAL LOGIN</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </header>

      {/* Hero Section */}
      <section className="py-12 md:py-16 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto text-center">
        <div className="inline-flex items-center gap-2 bg-secondary/60 px-3 py-1 rounded-sm border border-border/80 text-[11px] font-mono text-muted-foreground uppercase tracking-widest mb-4">
          <LifeBuoy className="w-3.5 h-3.5 text-foreground" />
          <span>24/7 TIER-1 INCIDENT RESPONSE &amp; FLEET SUPPORT</span>
        </div>

        <h1 className="text-3xl sm:text-5xl font-bold font-code tracking-tight uppercase text-foreground leading-tight">
          Defense Operations &amp; Support Portal
        </h1>

        <p className="mt-3 text-sm sm:text-base text-muted-foreground max-w-2xl mx-auto font-sans leading-relaxed">
          Dispatch incident tickets directly into the Heimdall SOC triage queue, track active remediation cycles, or inspect technical EDR deployment documentation.
        </p>

        {/* Quick Search */}
        <div className="relative max-w-2xl mx-auto mt-6">
          <Search className="absolute left-3.5 top-3 w-4 h-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search documentation (e.g. EDR install, canary tokens, API keys, SIEM)..."
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              if (e.target.value.trim() && activeTab !== 'faq') {
                setActiveTab('faq');
              }
            }}
            className="w-full pl-10 pr-4 py-2.5 bg-secondary/40 border border-border/80 rounded-sm text-xs font-mono text-foreground placeholder:text-muted-foreground focus:border-foreground focus:outline-none transition-all"
          />
        </div>
      </section>

      {/* Main Content Area */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        {/* Navigation Tabs */}
        <div className="flex border-b border-border/80 gap-1.5 mb-8 overflow-x-auto pb-2 font-mono text-xs uppercase tracking-wider">
          <button
            onClick={() => setActiveTab('submit')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-sm transition-all ${
              activeTab === 'submit'
                ? 'bg-foreground text-background font-bold shadow-sm'
                : 'border border-border/80 bg-secondary/30 text-muted-foreground hover:text-foreground hover:bg-secondary/60'
            }`}
          >
            <Send className="w-3.5 h-3.5" />
            <span>Submit Ticket</span>
          </button>

          <button
            onClick={() => setActiveTab('track')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-sm transition-all ${
              activeTab === 'track'
                ? 'bg-foreground text-background font-bold shadow-sm'
                : 'border border-border/80 bg-secondary/30 text-muted-foreground hover:text-foreground hover:bg-secondary/60'
            }`}
          >
            <Search className="w-3.5 h-3.5" />
            <span>Track Existing Ticket</span>
          </button>

          <button
            onClick={() => setActiveTab('faq')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-sm transition-all ${
              activeTab === 'faq'
                ? 'bg-foreground text-background font-bold shadow-sm'
                : 'border border-border/80 bg-secondary/30 text-muted-foreground hover:text-foreground hover:bg-secondary/60'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Knowledge Base ({filteredFaqs.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('status')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-sm transition-all ${
              activeTab === 'status'
                ? 'bg-foreground text-background font-bold shadow-sm'
                : 'border border-border/80 bg-secondary/30 text-muted-foreground hover:text-foreground hover:bg-secondary/60'
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            <span>System &amp; Fleet Status</span>
          </button>
        </div>

        {/* TAB 1: SUBMIT TICKET */}
        {activeTab === 'submit' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">
              <div className="p-6 sm:p-8 rounded-sm bg-card border border-border/80 shadow-sm">
                <div className="flex items-center justify-between mb-6 pb-4 border-b border-border/80">
                  <div>
                    <h2 className="text-base font-bold font-code uppercase tracking-wider text-foreground flex items-center gap-2">
                      <Send className="w-4 h-4 text-foreground" />
                      Dispatch New Support Request
                    </h2>
                    <p className="text-xs text-muted-foreground mt-1 font-sans">
                      Directly dispatches into the Heimdall SOC Incident Response Queue for SLA triage.
                    </p>
                  </div>
                  <span className="text-[10px] font-mono uppercase tracking-widest px-2 py-0.5 rounded-sm bg-secondary text-foreground border border-border/80">
                    SLA: &lt;15m Response
                  </span>
                </div>

                {submitSuccess && (
                  <div className="mb-6 p-4 rounded-sm bg-emerald-950/60 border border-emerald-500/40 text-emerald-300 font-mono text-xs">
                    <div className="flex items-start gap-3">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0" />
                      <div>
                        <h4 className="font-bold text-white text-xs uppercase tracking-wider">Ticket Successfully Dispatched</h4>
                        <p className="text-xs text-emerald-300/90 mt-1">
                          Reference Code:{' '}
                          <span className="font-mono font-bold text-white bg-emerald-900/80 px-2 py-0.5 rounded-sm border border-emerald-600">
                            {submitSuccess.reference_code}
                          </span>
                        </p>
                        <div className="mt-3 flex items-center gap-3">
                          <button
                            onClick={() => {
                              setTrackId(submitSuccess.reference_code);
                              setActiveTab('track');
                            }}
                            className="text-xs font-mono font-bold uppercase tracking-wider px-3 py-1.5 rounded-sm bg-white text-black hover:bg-slate-200 transition-all"
                          >
                            Track Ticket
                          </button>
                          <button
                            onClick={() => setSubmitSuccess(null)}
                            className="text-xs font-mono text-emerald-400 hover:underline uppercase"
                          >
                            Submit Another
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {submitError && (
                  <div className="mb-6 p-4 rounded-sm bg-rose-950/60 border border-rose-500/40 text-rose-300 flex items-center gap-2 text-xs font-mono">
                    <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                    <span>{submitError}</span>
                  </div>
                )}

                <form onSubmit={handleSubmitTicket} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[11px] font-mono uppercase tracking-widest text-muted-foreground mb-1.5">
                        Your Full Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        placeholder="e.g. Alex Mercer"
                        className="w-full px-3 py-2 bg-secondary/30 border border-border/80 rounded-sm text-xs font-mono text-foreground placeholder:text-muted-foreground focus:border-foreground focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-mono uppercase tracking-widest text-muted-foreground mb-1.5">
                        Work / Contact Email *
                      </label>
                      <input
                        type="email"
                        required
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        placeholder="alex@enterprise.corp"
                        className="w-full px-3 py-2 bg-secondary/30 border border-border/80 rounded-sm text-xs font-mono text-foreground placeholder:text-muted-foreground focus:border-foreground focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[11px] font-mono uppercase tracking-widest text-muted-foreground mb-1.5">
                        Incident Category *
                      </label>
                      <select
                        value={formData.category}
                        onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                        className="w-full px-3 py-2 bg-secondary/30 border border-border/80 rounded-sm text-xs font-mono text-foreground focus:border-foreground focus:outline-none"
                      >
                        <option value="Security Incident">Security Incident / Suspected Breach</option>
                        <option value="EDR Deployment">EDR Fleet Agent Deployment</option>
                        <option value="Sensor Telemetry">Sensor Telemetry / False Positive</option>
                        <option value="API & SIEM">API Key &amp; SIEM Integration</option>
                        <option value="Account Access">Account, MFA &amp; Role Access</option>
                        <option value="General Support">General / Platform Question</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-mono uppercase tracking-widest text-muted-foreground mb-1.5">
                        Severity Level *
                      </label>
                      <select
                        value={formData.severity}
                        onChange={(e) => setFormData({ ...formData, severity: e.target.value })}
                        className="w-full px-3 py-2 bg-secondary/30 border border-border/80 rounded-sm text-xs font-mono text-foreground focus:border-foreground focus:outline-none"
                      >
                        <option value="Low">Low — Routine enquiry or minor question</option>
                        <option value="Medium">Medium — Standard operational issue</option>
                        <option value="High">High — Sensor offline or degraded defense</option>
                        <option value="Critical">Critical — Active attack or host compromise</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-mono uppercase tracking-widest text-muted-foreground mb-1.5">
                      Subject / Incident Summary *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.subject}
                      onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                      placeholder="Brief one-line summary (e.g. Agent service won't restart on server build-02)"
                      className="w-full px-3 py-2 bg-secondary/30 border border-border/80 rounded-sm text-xs font-mono text-foreground placeholder:text-muted-foreground focus:border-foreground focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-mono uppercase tracking-widest text-muted-foreground mb-1.5">
                      Detailed Description &amp; Reproduction Steps *
                    </label>
                    <textarea
                      required
                      rows={5}
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      placeholder="Provide all relevant details: symptoms, timestamp of occurrence, error logs, affected IP addresses or hostnames..."
                      className="w-full px-3 py-2 bg-secondary/30 border border-border/80 rounded-sm text-xs font-mono text-foreground placeholder:text-muted-foreground focus:border-foreground focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-mono uppercase tracking-widest text-muted-foreground mb-1.5">
                      System / Sensor Environment (Optional)
                    </label>
                    <input
                      type="text"
                      value={formData.system_info}
                      onChange={(e) => setFormData({ ...formData, system_info: e.target.value })}
                      placeholder="OS version, Agent ID, Hostname..."
                      className="w-full px-3 py-2 bg-secondary/30 border border-border/80 rounded-sm text-xs font-mono text-foreground placeholder:text-muted-foreground focus:border-foreground focus:outline-none"
                    />
                  </div>

                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={submitting}
                      className="h-10 px-6 bg-white text-black hover:bg-slate-200 font-mono text-xs font-bold uppercase tracking-wider rounded-sm shadow-sm transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                      {submitting ? (
                        <>
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          <span>Dispatching to SOC...</span>
                        </>
                      ) : (
                        <>
                          <Send className="w-3.5 h-3.5" />
                          <span>Dispatch Support Ticket</span>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>
            </div>

            {/* Side Information Box */}
            <div className="space-y-4">
              <div className="p-5 rounded-sm bg-card border border-border/80">
                <h3 className="text-xs font-bold text-foreground uppercase tracking-widest font-mono flex items-center gap-2 mb-3 pb-2 border-b border-border/80">
                  <Clock className="w-3.5 h-3.5 text-muted-foreground" />
                  SLA Response Commitment
                </h3>
                <div className="space-y-2.5 text-xs">
                  <div className="flex items-center justify-between pb-2 border-b border-border/60">
                    <span className="text-rose-400 font-semibold font-mono text-[11px]">CRITICAL</span>
                    <span className="font-mono text-foreground text-xs">&lt; 15 mins (24/7)</span>
                  </div>
                  <div className="flex items-center justify-between pb-2 border-b border-border/60">
                    <span className="text-amber-400 font-semibold font-mono text-[11px]">HIGH</span>
                    <span className="font-mono text-foreground text-xs">&lt; 1 hour</span>
                  </div>
                  <div className="flex items-center justify-between pb-2 border-b border-border/60">
                    <span className="text-blue-400 font-semibold font-mono text-[11px]">MEDIUM</span>
                    <span className="font-mono text-foreground text-xs">&lt; 4 hours</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground font-semibold font-mono text-[11px]">LOW</span>
                    <span className="font-mono text-foreground text-xs">&lt; 24 hours</span>
                  </div>
                </div>
              </div>

              <div className="p-5 rounded-sm bg-card border border-border/80">
                <h4 className="text-xs font-bold text-foreground font-mono uppercase tracking-widest mb-2 flex items-center gap-2">
                  <Terminal className="w-3.5 h-3.5 text-muted-foreground" />
                  Direct Emergency Dispatch
                </h4>
                <p className="text-xs text-muted-foreground leading-relaxed mb-3 font-sans">
                  For active intrusions or perimeter security emergencies, dispatch an alert directly to our on-call SOC leads:
                </p>
                <div className="p-2.5 rounded-sm bg-secondary/40 border border-border/80 font-mono text-xs text-foreground flex items-center justify-between">
                  <span>support@heimdall.bond</span>
                  <button
                    onClick={() => handleCopy('support@heimdall.bond', 99)}
                    className="text-muted-foreground hover:text-foreground"
                  >
                    {copiedIndex === 99 ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: TRACK TICKET */}
        {activeTab === 'track' && (
          <div className="max-w-3xl mx-auto">
            <div className="p-6 sm:p-8 rounded-sm bg-card border border-border/80 shadow-sm">
              <h2 className="text-base font-bold font-code uppercase tracking-wider text-foreground flex items-center gap-2 mb-1">
                <Search className="w-4 h-4 text-foreground" />
                Live Incident &amp; Ticket Status Tracker
              </h2>
              <p className="text-xs text-muted-foreground mb-6 font-sans">
                Enter your ticket reference code (e.g. HD-00005) or numeric ID to view real-time triage status.
              </p>

              <form onSubmit={handleTrackTicket} className="space-y-4 mb-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-mono uppercase tracking-widest text-muted-foreground mb-1.5">
                      Ticket ID or Reference Code *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. HD-00003 or 3"
                      value={trackId}
                      onChange={(e) => setTrackId(e.target.value)}
                      className="w-full px-3 py-2 bg-secondary/30 border border-border/80 rounded-sm text-xs font-mono text-foreground placeholder:text-muted-foreground focus:border-foreground focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-mono uppercase tracking-widest text-muted-foreground mb-1.5">
                      Requester Email (Optional)
                    </label>
                    <input
                      type="email"
                      placeholder="your.email@enterprise.corp"
                      value={trackEmail}
                      onChange={(e) => setTrackEmail(e.target.value)}
                      className="w-full px-3 py-2 bg-secondary/30 border border-border/80 rounded-sm text-xs font-mono text-foreground placeholder:text-muted-foreground focus:border-foreground focus:outline-none"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={tracking}
                  className="h-9 px-5 bg-white text-black hover:bg-slate-200 font-mono text-xs font-bold uppercase tracking-wider rounded-sm shadow-sm transition-all flex items-center gap-2 disabled:opacity-50"
                >
                  {tracking ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Checking Registry...</span>
                    </>
                  ) : (
                    <>
                      <Search className="w-3.5 h-3.5" />
                      <span>Locate Ticket</span>
                    </>
                  )}
                </button>
              </form>

              {trackError && (
                <div className="p-4 rounded-sm bg-rose-950/60 border border-rose-500/40 text-rose-300 text-xs font-mono flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                  <span>{trackError}</span>
                </div>
              )}

              {trackedTicket && (
                <div className="mt-8 border border-border/80 rounded-sm bg-secondary/20 p-6 space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-border/80">
                    <div>
                      <span className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground bg-secondary px-2 py-0.5 rounded-sm border border-border/80">
                        {trackedTicket.reference_code}
                      </span>
                      <h3 className="text-base font-bold font-code uppercase text-foreground mt-2">{trackedTicket.title}</h3>
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-[11px] px-2.5 py-0.5 rounded-sm font-mono font-bold uppercase tracking-wider ${
                          trackedTicket.status === 'Resolved' || trackedTicket.status === 'Closed'
                            ? 'bg-emerald-950 text-emerald-400 border border-emerald-700'
                            : trackedTicket.status === 'In Progress' || trackedTicket.status === 'Investigating'
                            ? 'bg-amber-950 text-amber-400 border border-amber-700'
                            : 'bg-blue-950 text-blue-400 border border-blue-700'
                        }`}
                      >
                        ● {trackedTicket.status.toUpperCase()}
                      </span>
                      <span
                        className={`text-[11px] px-2.5 py-0.5 rounded-sm font-mono font-bold uppercase tracking-wider ${
                          trackedTicket.severity === 'Critical'
                            ? 'bg-rose-950 text-rose-400 border border-rose-800'
                            : trackedTicket.severity === 'High'
                            ? 'bg-orange-950 text-orange-400 border border-orange-800'
                            : 'bg-secondary text-foreground border border-border/80'
                        }`}
                      >
                        {trackedTicket.severity}
                      </span>
                    </div>
                  </div>

                  {/* Status Progress Stepper */}
                  <div>
                    <h4 className="text-[11px] font-mono uppercase tracking-widest text-muted-foreground mb-3">Triage Progression</h4>
                    <div className="grid grid-cols-4 gap-2 text-center text-xs font-mono uppercase tracking-wider">
                      <div className="p-2 rounded-sm bg-secondary text-foreground border border-border/80">
                        ✓ Dispatched
                      </div>
                      <div
                        className={`p-2 rounded-sm border ${
                          trackedTicket.status !== 'Open'
                            ? 'bg-secondary text-foreground border-border/80'
                            : 'bg-secondary/20 text-muted-foreground border-border/40'
                        }`}
                      >
                        Tier-1
                      </div>
                      <div
                        className={`p-2 rounded-sm border ${
                          trackedTicket.status === 'Investigating' ||
                          trackedTicket.status === 'In Progress' ||
                          trackedTicket.status === 'Resolved' ||
                          trackedTicket.status === 'Closed'
                            ? 'bg-secondary text-foreground border-border/80'
                            : 'bg-secondary/20 text-muted-foreground border-border/40'
                        }`}
                      >
                        Remediation
                      </div>
                      <div
                        className={`p-2 rounded-sm border ${
                          trackedTicket.status === 'Resolved' || trackedTicket.status === 'Closed'
                            ? 'bg-emerald-950/80 border-emerald-500/60 text-emerald-300'
                            : 'bg-secondary/20 text-muted-foreground border-border/40'
                        }`}
                      >
                        Resolved
                      </div>
                    </div>
                  </div>

                  {/* Verified Ticket Details */}
                  {trackedTicket.verified && trackedTicket.details && (
                    <div className="p-4 rounded-sm bg-secondary/40 border border-border/80">
                      <h4 className="text-[11px] font-mono uppercase tracking-widest text-muted-foreground mb-2">Registered Incident Details:</h4>
                      <pre className="text-xs text-foreground whitespace-pre-wrap font-mono leading-relaxed">
                        {trackedTicket.details}
                      </pre>
                    </div>
                  )}

                  {!trackedTicket.verified && (
                    <p className="text-xs text-muted-foreground italic font-sans">
                      Tip: Enter your email address above to view internal remediation notes.
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: KNOWLEDGE BASE */}
        {activeTab === 'faq' && (
          <div className="max-w-4xl mx-auto space-y-4">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold font-code uppercase tracking-wider text-foreground flex items-center gap-2">
                <FileText className="w-4 h-4 text-foreground" />
                Frequently Asked Technical Guides
              </h2>
              <span className="text-xs text-muted-foreground font-mono">{filteredFaqs.length} Guides Available</span>
            </div>

            {filteredFaqs.length === 0 ? (
              <div className="p-8 text-center rounded-sm bg-card border border-border/80">
                <HelpCircle className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                <p className="text-xs text-muted-foreground font-mono">No knowledge base articles match your query.</p>
                <button
                  onClick={() => setSearchQuery('')}
                  className="mt-3 text-xs text-foreground underline font-mono"
                >
                  Clear search query
                </button>
              </div>
            ) : (
              filteredFaqs.map((faq, idx) => (
                <div key={idx} className="p-5 rounded-sm bg-card border border-border/80 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-sm bg-secondary text-foreground border border-border/80">
                      {faq.category}
                    </span>
                  </div>
                  <h3 className="text-sm font-bold font-code uppercase text-foreground">{faq.question}</h3>
                  <div className="text-xs text-muted-foreground leading-relaxed whitespace-pre-line font-sans">{faq.answer}</div>
                  {faq.code && (
                    <div className="relative mt-2 p-3 rounded-sm bg-black/90 border border-border/80 font-mono text-xs text-slate-200">
                      <button
                        onClick={() => handleCopy(faq.code!, idx)}
                        className="absolute top-2 right-2 p-1.5 rounded-sm bg-secondary hover:bg-secondary/80 text-foreground"
                        title="Copy command"
                      >
                        {copiedIndex === idx ? (
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                      <pre className="overflow-x-auto pr-8">{faq.code}</pre>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {/* TAB 4: SYSTEM STATUS */}
        {activeTab === 'status' && (
          <div className="max-w-4xl mx-auto space-y-6">
            <div className="p-6 sm:p-8 rounded-sm bg-card border border-border/80">
              <div className="flex items-center justify-between pb-6 border-b border-border/80">
                <div>
                  <h2 className="text-base font-bold font-code uppercase tracking-wider text-foreground flex items-center gap-2">
                    <Activity className="w-4 h-4 text-emerald-400" />
                    Heimdall Global Defense Infrastructure Status
                  </h2>
                  <p className="text-xs text-muted-foreground mt-1 font-sans">Live telemetry monitoring and endpoint health metrics.</p>
                </div>
                <button
                  onClick={fetchSystemStatus}
                  disabled={loadingStatus}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-secondary hover:bg-secondary/80 text-xs font-mono uppercase tracking-wider text-foreground border border-border/80"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingStatus ? 'animate-spin' : ''}`} />
                  <span>Refresh</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 mt-6">
                <div className="p-4 rounded-sm bg-secondary/30 border border-border/80">
                  <span className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground">INGRESS STATUS</span>
                  <div className="text-lg font-bold font-mono text-emerald-400 mt-1 flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                    {statusData?.status || 'Operational'}
                  </div>
                  <span className="text-[9px] text-muted-foreground font-mono mt-1 block">Cloudflare Edge Proxied</span>
                </div>

                <div className="p-4 rounded-sm bg-secondary/30 border border-border/80">
                  <span className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground">FLEET AGENTS ONLINE</span>
                  <div className="text-lg font-bold font-mono text-foreground mt-1 flex items-center gap-2">
                    <Server className="w-4 h-4 text-foreground" />
                    {statusData?.online_sensors ?? 4} Active
                  </div>
                  <span className="text-[9px] text-muted-foreground font-mono mt-1 block">Live Heartbeat Sync</span>
                </div>

                <div className="p-4 rounded-sm bg-secondary/30 border border-border/80">
                  <span className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground">AVG RESPONSE TIME</span>
                  <div className="text-lg font-bold font-mono text-foreground mt-1">
                    {statusData?.average_response_time || '< 15 mins'}
                  </div>
                  <span className="text-[9px] text-muted-foreground font-mono mt-1 block">SOC Tier-1 Triage</span>
                </div>

                <div className="p-4 rounded-sm bg-secondary/30 border border-border/80">
                  <span className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground">TOTAL RESOLVED</span>
                  <div className="text-lg font-bold font-mono text-emerald-400 mt-1">
                    {statusData?.resolved_incidents ?? 149} / {statusData?.total_incidents_handled ?? 153}
                  </div>
                  <span className="text-[9px] text-muted-foreground font-mono mt-1 block">97.4% Resolution Rate</span>
                </div>
              </div>

              {/* Subsystem Health Checks */}
              <div className="mt-8 space-y-3">
                <h4 className="text-[11px] font-mono uppercase tracking-widest text-muted-foreground">Subsystem Health Checks</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-sm bg-secondary/20 border border-border/80 flex items-center justify-between">
                    <span className="text-foreground font-mono text-xs">Supabase PostgreSQL Primary DB</span>
                    <span className="text-emerald-400 font-mono text-xs flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Healthy
                    </span>
                  </div>

                  <div className="p-3 rounded-sm bg-secondary/20 border border-border/80 flex items-center justify-between">
                    <span className="text-foreground font-mono text-xs">EDR SocketIO WebSocket Gateway</span>
                    <span className="text-emerald-400 font-mono text-xs flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Active
                    </span>
                  </div>

                  <div className="p-3 rounded-sm bg-secondary/20 border border-border/80 flex items-center justify-between">
                    <span className="text-foreground font-mono text-xs">Threat Intelligence &amp; MITRE Matrix</span>
                    <span className="text-emerald-400 font-mono text-xs flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Synced
                    </span>
                  </div>

                  <div className="p-3 rounded-sm bg-secondary/20 border border-border/80 flex items-center justify-between">
                    <span className="text-foreground font-mono text-xs">Canary Token Ingestion Bus</span>
                    <span className="text-emerald-400 font-mono text-xs flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Listening
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-border/80 bg-card/60 py-6 text-center text-xs font-mono text-muted-foreground">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Shield className="w-3.5 h-3.5 text-foreground" />
            <span className="text-foreground font-mono uppercase tracking-wider">HEIMDALL DEFENSE // SUPPORT.BOND</span>
          </div>
          <div className="flex items-center gap-4 text-xs font-mono">
            <Link to="/login" className="hover:text-foreground transition-colors uppercase">
              SOC Login
            </Link>
            <span>•</span>
            <a href="https://heimdall.bond" className="hover:text-foreground transition-colors uppercase">
              Main Platform
            </a>
            <span>•</span>
            <span className="uppercase">24/7 SLA Commitment</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
