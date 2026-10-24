import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuthStore } from '@/store/authStore';
import api from '@/services/api';
import CyberSentinel3D from './CyberSentinel3D';
import { 
  Shield, 
  KeyRound, 
  Radio, 
  Terminal, 
  Eye, 
  EyeOff, 
  CheckCircle2, 
  AlertTriangle, 
  ArrowRight, 
  Cpu, 
  Activity, 
  Sun, 
  Moon, 
  Lock,
  X
} from 'lucide-react';
import { Button } from '@/components/ui/button';

interface HeimdallAuthExperienceProps {
  initialMode?: 'login' | 'register';
}

export default function HeimdallAuthExperience({ initialMode = 'login' }: HeimdallAuthExperienceProps) {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [acceptedAgreement, setAcceptedAgreement] = useState(false);
  const [showAgreementModal, setShowAgreementModal] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);
  const [isTyping, setIsTyping] = useState(false);

  // MFA states
  const [mfaRequired, setMfaRequired] = useState(false);
  const [mfaCode, setMfaCode] = useState('');
  const [tempToken, setTempToken] = useState('');

  // Live Chrono Clock (matches MainLayout)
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

  // Theme support (matches MainLayout)
  const [isDark, setIsDark] = useState(() => {
    return localStorage.getItem('theme') === 'dark' || 
      (!localStorage.getItem('theme') && window.matchMedia('(prefers-color-scheme: dark)').matches);
  });

  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [isDark]);

  const navigate = useNavigate();
  const setAuth = useAuthStore((state) => state.setAuth);

  const handleInputFocus = () => setIsTyping(true);
  const handleInputBlur = () => setIsTyping(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const response = await api.post('/auth/login', { username, password });
      if (response.data.mfa_required) {
        setMfaRequired(true);
        setTempToken(response.data.temp_token);
      } else {
        setAuth(response.data.access_token, response.data.user);
        navigate('/dashboard');
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Access Denied: Invalid Operator Credentials');
    } finally {
      setLoading(false);
    }
  };

  const handleMfaSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const response = await api.post(
        '/auth/login/mfa',
        { code: mfaCode },
        { headers: { Authorization: `Bearer ${tempToken}` } }
      );
      setAuth(response.data.access_token, response.data.user);
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Security Rejection: Invalid TOTP Token');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!acceptedAgreement) {
      setError('Operator Clearance Halted: You must review and agree to the User Agreement and terms before enrolling.');
      return;
    }

    setLoading(true);
    try {
      await api.post('/auth/register', { username, email, password });
      setSuccess(true);
      setTimeout(() => {
        setMode('login');
        setSuccess(false);
        navigate('/login');
      }, 1600);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Clearance Rejection: Enrollment failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-grid-hairline bg-background text-foreground flex flex-col justify-between relative overflow-x-hidden select-none font-sans transition-colors duration-200">
      {/* Top Aerospace Command Bar (Matches MainLayout exactly) */}
      <header className="h-13 bg-white/85 dark:bg-[#070b12]/85 backdrop-blur-xl border-b border-border/80 flex items-center justify-between px-4 shrink-0 z-20">
        <div className="flex items-center gap-4">
          <div
            onClick={() => navigate('/login')}
            className="flex items-center gap-2.5 cursor-pointer"
          >
            {/* Geometric High-Tech Shield Emblem (Exact match to MainLayout) */}
            <div className="relative w-7 h-7 flex items-center justify-center bg-slate-900 dark:bg-white text-white dark:text-black rounded-sm shadow-sm">
              <Shield className="w-4 h-4 fill-current" />
              <div className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 bg-emerald-500 rounded-full"></div>
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-sm tracking-wider font-code text-foreground dark:text-white">
                  HEIMDALL
                </span>
                <span className="text-[10px] font-mono px-1 py-0.2 bg-secondary text-muted-foreground rounded">
                  v2.4
                </span>
              </div>
              <p className="text-[9px] font-mono tracking-widest text-muted-foreground uppercase leading-none">
                AEROSPACE SOC // ACCESS TERMINAL
              </p>
            </div>
          </div>
        </div>

        {/* Center Live Telemetry Status (Matches MainLayout) */}
        <div className="hidden lg:flex items-center gap-6 font-mono text-[11px] text-muted-foreground tracking-wider">
          <div className="flex items-center gap-2 bg-secondary/50 px-2.5 py-1 rounded border border-border/60">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            <span className="text-foreground dark:text-slate-200 font-semibold">GRID TELEMETRY: 99.98%</span>
          </div>

          <div className="flex items-center gap-1.5">
            <Radio className="w-3.5 h-3.5 text-amber-500" />
            <span className="text-amber-600 dark:text-amber-400 font-semibold">DEFCON 2 // ELEVATED</span>
          </div>

          <div className="flex items-center gap-1.5 font-mono text-muted-foreground">
            <span>CHRONO:</span>
            <span className="text-foreground dark:text-slate-200 font-bold">{utcTime || '00:00:00 UTC'}</span>
          </div>
        </div>

        {/* Right Action Cluster */}
        <div className="flex items-center gap-2.5">
          <div className="hidden sm:flex items-center gap-2 font-mono text-[10px] text-muted-foreground bg-secondary/40 px-2 py-1 rounded border border-border/50">
            <Lock className="w-3 h-3 text-emerald-500" />
            <span>AUTHENTICATION GATE [L-IV]</span>
          </div>

          {/* Mode Switcher Tabs */}
          <div className="flex p-0.5 rounded-sm bg-secondary/60 border border-border">
            <button
              onClick={() => {
                setMode('login');
                setError('');
                navigate('/login');
              }}
              className={`px-2.5 py-1 text-[11px] font-mono uppercase tracking-wider rounded-sm transition-all cursor-pointer ${
                mode === 'login'
                  ? 'bg-background text-foreground font-bold shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Sign In
            </button>
            <button
              onClick={() => {
                setMode('register');
                setError('');
                navigate('/register');
              }}
              className={`px-2.5 py-1 text-[11px] font-mono uppercase tracking-wider rounded-sm transition-all cursor-pointer ${
                mode === 'register'
                  ? 'bg-background text-foreground font-bold shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Enroll
            </button>
          </div>

          {/* Light / Dark Mode Tactical Switcher (Matches MainLayout exactly) */}
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={() => setIsDark(!isDark)} 
            className="h-8 w-8 text-muted-foreground hover:text-foreground hover:bg-secondary/70 transition-colors"
            title={isDark ? "Switch to High-Precision Light Lab" : "Switch to Deep Space Dark"}
          >
            {isDark ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-slate-700" />}
          </Button>
        </div>
      </header>

      {/* Main Body Shell */}
      <main className="relative z-10 flex-1 max-w-7xl mx-auto w-full px-6 py-8 flex flex-col lg:flex-row items-center justify-between gap-12">
        {/* Left Hero Column with 3D Cyber Sentinel */}
        <div className="flex-1 flex flex-col items-center lg:items-start text-center lg:text-left max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-sm bg-secondary/80 border border-border text-xs font-mono text-muted-foreground mb-6 shadow-xs">
            <Radio className="w-3.5 h-3.5 text-emerald-500 animate-pulse" />
            <span className="font-semibold text-foreground">AUTONOMOUS AEROSPACE DEFENSE MESH</span>
            <span className="text-[10px] text-muted-foreground">// ZERO TRUST</span>
          </div>

          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-foreground mb-4 leading-[1.15] font-sans">
            The Sentinel for{' '}
            <span className="bg-gradient-to-r from-cyan-500 via-indigo-500 to-purple-500 dark:from-cyan-400 dark:via-sky-300 dark:to-purple-400 bg-clip-text text-transparent">
              Autonomous Defense
            </span>
          </h1>

          <p className="text-sm sm:text-base text-muted-foreground mb-8 leading-relaxed max-w-xl font-light">
            Heimdall converges real-time decoy canary tokens, automated MITRE ATT&CK kill-chain correlation, and neural defense agents into an unbreachable aerospace SOC console.
          </p>

          {/* 3D Animated Sentinel Component */}
          <div className="relative w-full flex flex-col items-center lg:items-start my-2">
            <CyberSentinel3D isInteracting={isTyping} className="mb-2" />

            {/* Tactical HUD Telemetry underneath the Sentinel */}
            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-4 text-[11px] font-mono text-muted-foreground pt-3 border-t border-border/80 w-full max-w-md">
              <span className="flex items-center gap-1.5 text-foreground font-semibold">
                <Cpu className="w-3.5 h-3.5 text-primary" />
                AEGIS-IV CORE: ONLINE
              </span>
              <span className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-semibold">
                <Activity className="w-3.5 h-3.5" />
                360° RADAR SWEEP ACTIVE
              </span>
            </div>
          </div>
        </div>

        {/* Right Tactical Cockpit Terminal Card (Matches MainLayout & Dashboard styles) */}
        <div className="w-full lg:max-w-md">
          <div className="relative glass-panel rounded-sm p-6 sm:p-8 shadow-md">
            {/* Corner Tech Reticles */}
            <div className="technical-corner" />

            {/* Card Header */}
            <div className="flex items-center justify-between pb-4 mb-6 border-b border-border">
              <div className="flex items-center gap-2">
                <Terminal className="w-4 h-4 text-primary" />
                <span className="text-xs font-mono font-bold tracking-widest text-foreground uppercase">
                  {mode === 'login' ? 'OPERATOR UPLINK TERMINAL' : 'CLEARANCE ENROLLMENT'}
                </span>
              </div>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-secondary text-muted-foreground border border-border">
                CLEARANCE // L-IV
              </span>
            </div>

            {/* Error Notification */}
            {error && (
              <div className="mb-5 p-3 rounded-sm bg-destructive/10 border border-destructive/20 text-destructive text-xs font-mono flex items-center justify-between shadow-xs">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-destructive shrink-0" />
                  <span>[ERROR] {error}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setError('')}
                  className="text-destructive hover:opacity-80 font-bold text-sm px-1"
                >
                  ×
                </button>
              </div>
            )}

            {/* Success Notification */}
            {success && (
              <div className="mb-5 p-3 rounded-sm bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs font-mono flex items-center gap-2 shadow-xs animate-pulse">
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                <span>[AUTHORIZED] Clearance registered. Routing to uplink terminal...</span>
              </div>
            )}

            {/* Authentication Forms */}
            {mode === 'login' ? (
              !mfaRequired ? (
                <form onSubmit={handleLogin} className="space-y-4">
                  <div>
                    <label
                      htmlFor="op_id"
                      className="block text-[10px] font-mono text-muted-foreground uppercase tracking-widest mb-1.5"
                    >
                      Operator ID / Username
                    </label>
                    <input
                      id="op_id"
                      type="text"
                      placeholder="e.g. OP-ADMIN"
                      value={username}
                      onFocus={handleInputFocus}
                      onBlur={handleInputBlur}
                      onChange={(e) => setUsername(e.target.value)}
                      required
                      className="w-full h-9 px-3 bg-secondary/40 text-foreground border border-border rounded-sm outline-none text-xs font-mono focus:border-primary focus:ring-1 focus:ring-primary transition-all placeholder:text-muted-foreground/50"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label
                        htmlFor="op_pwd"
                        className="block text-[10px] font-mono text-muted-foreground uppercase tracking-widest"
                      >
                        Passphrase
                      </label>
                      <span className="text-[10px] font-mono text-primary/80 hover:text-primary hover:underline cursor-pointer">
                        Reset Passphrase?
                      </span>
                    </div>
                    <div className="relative">
                      <input
                        id="op_pwd"
                        type={showPassword ? 'text' : 'password'}
                        placeholder="••••••••••••"
                        value={password}
                        onFocus={handleInputFocus}
                        onBlur={handleInputBlur}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        className="w-full h-9 px-3 pr-10 bg-secondary/40 text-foreground border border-border rounded-sm outline-none text-xs font-mono focus:border-primary focus:ring-1 focus:ring-primary transition-all"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      >
                        {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>

                  <Button
                    type="submit"
                    disabled={loading}
                    className="w-full h-9 mt-3 cyber-button flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {loading ? 'INITIALIZING UPLINK...' : 'INITIALIZE UPLINK'}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Button>
                </form>
              ) : (
                <form onSubmit={handleMfaSubmit} className="space-y-4">
                  <div className="text-center mb-4">
                    <div className="w-10 h-10 mx-auto mb-2 rounded-sm bg-secondary flex items-center justify-center text-primary shadow-xs">
                      <KeyRound className="w-5 h-5 animate-pulse" />
                    </div>
                    <h3 className="text-xs font-mono font-bold text-foreground tracking-wider uppercase">Two-Factor Authentication</h3>
                    <p className="text-[11px] text-muted-foreground mt-1 font-mono">Transmit 6-digit TOTP token to verify clearance.</p>
                  </div>

                  <div>
                    <input
                      id="mfaCode"
                      type="text"
                      placeholder="000000"
                      value={mfaCode}
                      onFocus={handleInputFocus}
                      onBlur={handleInputBlur}
                      onChange={(e) => setMfaCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      className="w-full h-11 text-center font-mono text-xl tracking-[0.5em] bg-secondary/40 text-foreground border border-border focus:border-primary rounded-sm outline-none"
                      required
                    />
                  </div>

                  <Button
                    type="submit"
                    disabled={loading}
                    className="w-full h-9 cyber-button cursor-pointer"
                  >
                    {loading ? 'VERIFYING TOKEN...' : 'VERIFY TOKEN'}
                  </Button>

                  <button
                    type="button"
                    onClick={() => setMfaRequired(false)}
                    className="w-full text-xs font-mono text-muted-foreground hover:text-foreground hover:underline cursor-pointer text-center pt-2"
                  >
                    Abort authentication attempt
                  </button>
                </form>
              )
            ) : (
              <form onSubmit={handleRegister} className="space-y-4">
                <div>
                  <label
                    htmlFor="reg_user"
                    className="block text-[10px] font-mono text-muted-foreground uppercase tracking-widest mb-1.5"
                  >
                    Operator Handle
                  </label>
                  <input
                    id="reg_user"
                    type="text"
                    placeholder="OP-XXXX"
                    value={username}
                    onFocus={handleInputFocus}
                    onBlur={handleInputBlur}
                    onChange={(e) => setUsername(e.target.value)}
                    required
                    className="w-full h-9 px-3 bg-secondary/40 text-foreground border border-border rounded-sm outline-none text-xs font-mono focus:border-primary focus:ring-1 focus:ring-primary transition-all"
                  />
                </div>

                <div>
                  <label
                    htmlFor="reg_mail"
                    className="block text-[10px] font-mono text-muted-foreground uppercase tracking-widest mb-1.5"
                  >
                    Comms Relay / Email
                  </label>
                  <input
                    id="reg_mail"
                    type="email"
                    placeholder="operator@soc.nexus"
                    value={email}
                    onFocus={handleInputFocus}
                    onBlur={handleInputBlur}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="w-full h-9 px-3 bg-secondary/40 text-foreground border border-border rounded-sm outline-none text-xs font-mono focus:border-primary focus:ring-1 focus:ring-primary transition-all"
                  />
                </div>

                <div>
                  <label
                    htmlFor="reg_pwd"
                    className="block text-[10px] font-mono text-muted-foreground uppercase tracking-widest mb-1.5"
                  >
                    Security Passphrase
                  </label>
                  <div className="relative">
                    <input
                      id="reg_pwd"
                      type={showPassword ? 'text' : 'password'}
                      placeholder="••••••••••••"
                      value={password}
                      onFocus={handleInputFocus}
                      onBlur={handleInputBlur}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      className="w-full h-9 px-3 pr-10 bg-secondary/40 text-foreground border border-border rounded-sm outline-none text-xs font-mono focus:border-primary focus:ring-1 focus:ring-primary transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                  <p className="text-[10px] font-mono text-muted-foreground mt-1">
                    Requirement: Minimum 8 characters with alphanumeric credentials.
                  </p>
                </div>

                {/* Operator Agreement & Consent Checkbox */}
                <div className="pt-1 space-y-2">
                  <div className="flex items-start gap-2.5 p-2.5 rounded-sm bg-secondary/30 border border-border/80">
                    <input
                      id="accept_agreement"
                      type="checkbox"
                      checked={acceptedAgreement}
                      onChange={(e) => setAcceptedAgreement(e.target.checked)}
                      className="mt-0.5 h-3.5 w-3.5 rounded-xs accent-foreground bg-secondary border border-border cursor-pointer shrink-0"
                    />
                    <label
                      htmlFor="accept_agreement"
                      className="text-[11px] font-mono text-muted-foreground leading-relaxed cursor-pointer select-none"
                    >
                      I confirm and agree to the{' '}
                      <Link
                        to="/agreement"
                        target="_blank"
                        className="text-foreground underline hover:text-white"
                      >
                        User Agreement
                      </Link>
                      ,{' '}
                      <Link
                        to="/terms"
                        target="_blank"
                        className="text-foreground underline hover:text-white"
                      >
                        Terms
                      </Link>
                      , and{' '}
                      <Link
                        to="/privacy"
                        target="_blank"
                        className="text-foreground underline hover:text-white"
                      >
                        Privacy Policy
                      </Link>
                      , authorizing autonomous incident containment.
                    </label>
                  </div>

                  <div className="flex items-center justify-between text-[10px] font-mono text-muted-foreground px-1">
                    <span>MANDATORY CLEARANCE</span>
                    <button
                      type="button"
                      onClick={() => setShowAgreementModal(true)}
                      className="text-foreground hover:underline uppercase flex items-center gap-1 cursor-pointer"
                    >
                      <span>Review In-Terminal Summary</span>
                    </button>
                  </div>
                </div>

                <Button
                  type="submit"
                  disabled={loading || success}
                  className="w-full h-9 mt-3 cyber-button flex items-center justify-center gap-2 cursor-pointer"
                >
                  {loading ? 'TRANSMITTING CREDENTIALS...' : 'REQUEST SOC CLEARANCE'}
                  <ArrowRight className="w-3.5 h-3.5" />
                </Button>
              </form>
            )}

            {/* Bottom Switching Link */}
            <div className="mt-6 pt-4 border-t border-border text-center text-xs font-mono text-muted-foreground">
              {mode === 'login' ? (
                <>
                  Unregistered SOC Node?{' '}
                  <span
                    onClick={() => {
                      setMode('register');
                      setError('');
                      navigate('/register');
                    }}
                    className="text-primary hover:underline cursor-pointer font-bold"
                  >
                    Request Clearance →
                  </span>
                </>
              ) : (
                <>
                  Existing SOC Operator?{' '}
                  <span
                    onClick={() => {
                      setMode('login');
                      setError('');
                      navigate('/login');
                    }}
                    className="text-primary hover:underline cursor-pointer font-bold"
                  >
                    Access Uplink →
                  </span>
                </>
              )}
            </div>
          </div>
        </div>
      </main>

      {/* Footer System Telemetry (Matches MainLayout & Application) */}
      <footer className="relative z-20 w-full max-w-7xl mx-auto px-6 py-4 border-t border-border/80 flex flex-col sm:flex-row items-center justify-between text-[11px] font-mono text-muted-foreground gap-4">
        <div className="flex items-center gap-2">
          <span>HEIMDALL THREAT MATRIX // ALL SYSTEMS NOMINAL</span>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-6 text-[11px] font-mono">
          <Link to="/agreement" className="hover:text-foreground transition-colors uppercase">
            User Agreement
          </Link>
          <Link to="/demo" className="hover:text-foreground transition-colors uppercase">
            Sandbox Tour
          </Link>
          <Link to="/tools/ioc-lookup" className="hover:text-foreground transition-colors uppercase">
            IOC Intelligence
          </Link>
          <a
            href="https://support.heimdall.bond"
            target="_blank"
            rel="noreferrer"
            className="hover:text-foreground transition-colors uppercase"
          >
            SOC Helpdesk
          </a>
          <a
            href="https://api.heimdall.bond/api/health"
            target="_blank"
            rel="noreferrer"
            className="hover:text-foreground transition-colors uppercase flex items-center gap-1.5"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block" />
            <span>API Uplink</span>
          </a>
        </div>
      </footer>

      {/* Interactive Operator Agreement Modal */}
      {showAgreementModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
          <div className="w-full max-w-xl bg-card border border-border/90 rounded-sm shadow-2xl p-6 font-mono space-y-4 max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-border/80">
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-emerald-400" />
                <h3 className="font-bold text-xs uppercase tracking-wider text-foreground">
                  OPERATOR USER AGREEMENT // EULA SUMMARY
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowAgreementModal(false)}
                className="text-muted-foreground hover:text-foreground text-xs p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-3.5 pr-2 text-xs text-muted-foreground leading-relaxed font-sans">
              <div className="p-3 rounded-sm bg-secondary/40 border border-border/80 font-mono text-[11px] text-foreground">
                MANDATORY CLAUSES FOR ENROLLING SOC OPERATORS &amp; ENDPOINT ASSETS
              </div>

              <div>
                <h4 className="font-bold font-mono text-xs uppercase text-foreground mb-1">
                  1. Authorized Defensive Access
                </h4>
                <p>
                  You certify that you have written authorization to deploy sensors and monitor assets on your enrolled domains. Malicious deployment or unauthorized reconnaissance is strictly prohibited and grounds for immediate termination.
                </p>
              </div>

              <div>
                <h4 className="font-bold font-mono text-xs uppercase text-foreground mb-1">
                  2. Autonomous Remediation Authorization
                </h4>
                <p>
                  You explicitly authorize Heimdall to execute sub-second containment actions, including automated firewall blackholing, process termination, and host quarantine upon detection of verified cyber attack vectors.
                </p>
              </div>

              <div>
                <h4 className="font-bold font-mono text-xs uppercase text-foreground mb-1">
                  3. Telemetry Processing &amp; Encrypted Transport
                </h4>
                <p>
                  All sensor telemetry is encrypted in transit via TLS 1.3. Heimdall does not inspect decrypted TLS message bodies. Anonymized threat indicators enter our collective defense feed to protect participating networks.
                </p>
              </div>

              <div>
                <h4 className="font-bold font-mono text-xs uppercase text-foreground mb-1">
                  4. Safe Harbor Directive
                </h4>
                <p>
                  Defensive security research conducted in good faith is protected under our Safe Harbor commitment. Coordinated vulnerability reports are handled under an explicit 48-hour response SLA.
                </p>
              </div>
            </div>

            <div className="pt-3 border-t border-border/80 flex flex-col sm:flex-row items-center justify-between gap-3 font-mono text-xs">
              <Link
                to="/agreement"
                target="_blank"
                className="text-muted-foreground hover:text-foreground underline text-[11px]"
              >
                Read Complete Legal Text &rarr;
              </Link>
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowAgreementModal(false)}
                  className="h-8 text-xs cursor-pointer flex-1 sm:flex-initial"
                >
                  DISMISS
                </Button>
                <Button
                  type="button"
                  onClick={() => {
                    setAcceptedAgreement(true);
                    setShowAgreementModal(false);
                  }}
                  className="h-8 text-xs bg-white text-black hover:bg-slate-200 cursor-pointer flex-1 sm:flex-initial font-bold"
                >
                  ACCEPT &amp; CONFIRM
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
