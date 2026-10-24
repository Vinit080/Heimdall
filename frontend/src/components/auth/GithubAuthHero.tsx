import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/store/authStore';
import api from '@/services/api';
import { Shield, KeyRound, Sparkles, ChevronRight, Lock, CheckCircle2, ArrowRight } from 'lucide-react';

interface GithubAuthHeroProps {
  initialMode?: 'login' | 'register';
}

export default function GithubAuthHero({ initialMode = 'login' }: GithubAuthHeroProps) {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);
  const [heroEmail, setHeroEmail] = useState('');

  // MFA states
  const [mfaRequired, setMfaRequired] = useState(false);
  const [mfaCode, setMfaCode] = useState('');
  const [tempToken, setTempToken] = useState('');

  const navigate = useNavigate();
  const setAuth = useAuthStore((state) => state.setAuth);

  useEffect(() => {
    setMode(initialMode);
    setError('');
  }, [initialMode]);

  const handleHeroQuickStart = (e: React.FormEvent) => {
    e.preventDefault();
    if (heroEmail.trim()) {
      setEmail(heroEmail);
      if (heroEmail.includes('@')) {
        setUsername(heroEmail.split('@')[0]);
      } else {
        setUsername(heroEmail);
      }
      setMode('register');
    }
  };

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
      setError(err.response?.data?.message || 'Incorrect operator credentials.');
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
      setError(err.response?.data?.message || 'Invalid two-factor authentication token.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await api.post('/auth/register', { username, email, password });
      setSuccess(true);
      setTimeout(() => {
        setMode('login');
        setSuccess(false);
      }, 1600);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Account registration failed.');
    } finally {
      setLoading(false);
    }
  };

  // Cosmic background stars
  const stars = [
    { top: '12%', left: '15%', size: 2, delay: '0.2s' },
    { top: '24%', left: '82%', size: 3, delay: '1.1s' },
    { top: '38%', left: '8%', size: 1.5, delay: '0.6s' },
    { top: '45%', left: '92%', size: 2.5, delay: '1.8s' },
    { top: '65%', left: '22%', size: 2, delay: '0.4s' },
    { top: '72%', left: '78%', size: 3, delay: '1.4s' },
    { top: '82%', left: '35%', size: 1.5, delay: '2.1s' },
    { top: '88%', left: '62%', size: 2, delay: '0.9s' },
    { top: '18%', left: '48%', size: 2, delay: '1.5s' },
    { top: '55%', left: '5%', size: 3, delay: '0.3s' },
    { top: '32%', left: '70%', size: 2, delay: '2.4s' },
    { top: '78%', left: '88%', size: 2.5, delay: '1.7s' },
  ];

  return (
    <div className="min-h-screen bg-[#040d21] text-[#f0f6fc] flex flex-col justify-between overflow-x-hidden relative font-sans select-none">
      {/* Background Starfield */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {stars.map((s, idx) => (
          <div
            key={idx}
            className="absolute rounded-full bg-white animate-star-twinkle shadow-[0_0_8px_rgba(255,255,255,0.8)]"
            style={{
              top: s.top,
              left: s.left,
              width: `${s.size}px`,
              height: `${s.size}px`,
              animationDelay: s.delay,
            }}
          />
        ))}

        {/* Ambient Cosmic Radial Nebulas */}
        <div className="absolute top-[-10%] left-1/2 -translate-x-1/2 w-[1000px] h-[550px] bg-gradient-to-b from-blue-600/10 via-indigo-600/5 to-transparent blur-[120px] rounded-full pointer-events-none" />
        <div className="absolute bottom-[-5%] left-1/2 -translate-x-1/2 w-[750px] h-[350px] bg-gradient-to-t from-fuchsia-600/25 via-purple-600/15 to-transparent blur-[100px] rounded-full pointer-events-none" />
      </div>

      {/* Top Navigation Bar - GitHub Styled */}
      <header className="relative z-20 w-full max-w-7xl mx-auto px-6 py-4 flex items-center justify-between border-b border-white/5">
        <div className="flex items-center gap-8">
          {/* Heimdall Logo */}
          <div
            onClick={() => navigate('/login')}
            className="flex items-center gap-2.5 cursor-pointer group"
          >
            <div className="w-9 h-9 rounded-full bg-white/5 border border-white/10 flex items-center justify-center group-hover:border-primary/50 group-hover:bg-primary/10 transition-all duration-300">
              <Shield className="w-5 h-5 text-white group-hover:text-primary transition-colors" />
            </div>
            <span className="font-bold text-lg tracking-wider font-code text-white">HEIMDALL</span>
          </div>

          {/* Navigation Items */}
          <nav className="hidden lg:flex items-center gap-6 text-sm text-[#8b949e]">
            <span className="hover:text-white transition-colors cursor-pointer flex items-center gap-1">
              Platform <span className="text-[10px] opacity-60">▼</span>
            </span>
            <span className="hover:text-white transition-colors cursor-pointer flex items-center gap-1">
              Solutions <span className="text-[10px] opacity-60">▼</span>
            </span>
            <span className="hover:text-white transition-colors cursor-pointer">Threat Mesh</span>
            <span className="hover:text-white transition-colors cursor-pointer">Autonomous Agents</span>
            <span className="hover:text-white transition-colors cursor-pointer">Pricing</span>
          </nav>
        </div>

        {/* Search & Auth Actions */}
        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-md bg-[#161b22]/80 border border-[#30363d] text-xs text-[#8b949e] w-48 justify-between hover:border-[#8b949e]/50 transition-colors cursor-text">
            <span>Search threats, CVEs...</span>
            <kbd className="px-1.5 py-0.5 rounded bg-white/5 border border-white/10 text-[10px] font-mono">/</kbd>
          </div>

          <button
            onClick={() => {
              setMode('login');
              navigate('/login');
            }}
            className={`text-sm px-3 py-1.5 rounded-md transition-colors ${
              mode === 'login' ? 'text-white font-medium bg-white/10' : 'text-[#8b949e] hover:text-white'
            }`}
          >
            Sign in
          </button>

          <button
            onClick={() => {
              setMode('register');
              navigate('/register');
            }}
            className="text-sm px-3 py-1.5 rounded-md border border-[#30363d] bg-white/5 hover:bg-white/10 text-white font-medium transition-all hover:border-[#8b949e]/50"
          >
            Sign up
          </button>
        </div>
      </header>

      {/* Hero Section */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 pt-12 pb-24 text-center max-w-4xl mx-auto w-full">
        {/* Animated Badge */}
        <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full border border-purple-500/30 bg-purple-500/10 backdrop-blur-md mb-8 animate-pulse-glow">
          <Sparkles className="w-3.5 h-3.5 text-purple-400" />
          <span className="text-xs font-medium text-purple-200 tracking-wide">
            Heimdall Autonomous SOC Mesh 2.0 // Neural Defense
          </span>
          <ChevronRight className="w-3 h-3 text-purple-400" />
        </div>

        {/* Hero Title */}
        <h1 className="text-4xl sm:text-6xl lg:text-7xl font-bold tracking-tight text-white mb-6 leading-[1.1]">
          The future of cyber defense{' '}
          <span className="block bg-gradient-to-r from-blue-300 via-indigo-200 to-purple-300 bg-clip-text text-transparent">
            happens together
          </span>
        </h1>

        {/* Hero Subtitle */}
        <p className="text-base sm:text-lg text-[#8b949e] max-w-2xl mb-10 leading-relaxed font-light">
          Vectors and zero-days evolve, but defense endures. With Heimdall, autonomous AI agents, neural honeypots, and SOC operators unite on one surface.
        </p>

        {/* Quick Email CTA Bar (from GitHub screenshot) */}
        <form
          onSubmit={handleHeroQuickStart}
          className="flex flex-col sm:flex-row items-center gap-3 w-full max-w-xl mb-10"
        >
          <div className="relative w-full">
            <input
              type="text"
              placeholder="Enter your comms or operator ID"
              value={heroEmail}
              onChange={(e) => setHeroEmail(e.target.value)}
              className="w-full h-11 px-4 text-sm bg-white text-slate-900 placeholder-slate-500 rounded-md outline-none focus:ring-2 focus:ring-primary shadow-lg font-medium"
            />
          </div>
          <button
            type="submit"
            className="w-full sm:w-auto whitespace-nowrap h-11 px-6 bg-[#238636] hover:bg-[#2ea043] active:bg-[#29903b] text-white font-semibold text-sm rounded-md shadow-md transition-all flex items-center justify-center gap-2 hover:shadow-[0_0_20px_rgba(35,134,54,0.4)] cursor-pointer"
          >
            Sign up for Heimdall
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        {/* Flash Error Banner */}
        {error && (
          <div className="w-full max-w-md mb-6 p-3 rounded-md border border-red-500/40 bg-red-500/10 text-red-400 text-sm flex items-center justify-between shadow-lg backdrop-blur-md">
            <span>{error}</span>
            <button
              onClick={() => setError('')}
              className="text-red-400 hover:text-white text-lg font-bold px-1 cursor-pointer"
            >
              ×
            </button>
          </div>
        )}

        {/* Flash Success Banner */}
        {success && (
          <div className="w-full max-w-md mb-6 p-3.5 rounded-md border border-emerald-500/40 bg-emerald-500/10 text-emerald-400 text-sm flex items-center justify-center gap-2 shadow-lg backdrop-blur-md animate-pulse">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            Clearance credentials registered! Initializing terminal uplink...
          </div>
        )}

        {/* Floating Glassmorphic Auth Terminal Card */}
        <div className="w-full max-w-md bg-[#161b22]/90 backdrop-blur-xl border border-[#30363d] hover:border-purple-500/30 rounded-xl shadow-2xl p-6 sm:p-8 text-left transition-all duration-300 relative group">
          {/* Subtle neon gradient top edge */}
          <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-500 opacity-60 rounded-t-xl" />

          {/* Mode Tabs */}
          <div className="flex border-b border-[#30363d] mb-6">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
                navigate('/login');
              }}
              className={`flex-1 pb-3 text-sm font-medium transition-all border-b-2 text-center cursor-pointer ${
                mode === 'login'
                  ? 'border-[#58a6ff] text-white'
                  : 'border-transparent text-[#8b949e] hover:text-white'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError('');
                navigate('/register');
              }}
              className={`flex-1 pb-3 text-sm font-medium transition-all border-b-2 text-center cursor-pointer ${
                mode === 'register'
                  ? 'border-[#58a6ff] text-white'
                  : 'border-transparent text-[#8b949e] hover:text-white'
              }`}
            >
              Create Account
            </button>
          </div>

          {mode === 'login' ? (
            !mfaRequired ? (
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label htmlFor="login_username" className="block text-xs font-medium text-[#f0f6fc] mb-1.5 uppercase tracking-wider font-code">
                    Operator ID or Email
                  </label>
                  <input
                    id="login_username"
                    type="text"
                    placeholder="admin or operator@soc.nexus"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    required
                    className="w-full h-10 px-3 bg-[#0d1117] text-white border border-[#30363d] focus:border-[#58a6ff] focus:ring-1 focus:ring-[#58a6ff] rounded-md outline-none text-sm transition-all font-mono placeholder:text-muted-foreground/40"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label htmlFor="login_password" className="block text-xs font-medium text-[#f0f6fc] uppercase tracking-wider font-code">
                      Passphrase
                    </label>
                    <span className="text-xs text-[#58a6ff] hover:underline cursor-pointer">
                      Forgot passphrase?
                    </span>
                  </div>
                  <input
                    id="login_password"
                    type="password"
                    placeholder="••••••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="w-full h-10 px-3 bg-[#0d1117] text-white border border-[#30363d] focus:border-[#58a6ff] focus:ring-1 focus:ring-[#58a6ff] rounded-md outline-none text-sm transition-all font-mono"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-10 mt-2 bg-[#238636] hover:bg-[#2ea043] active:bg-[#29903b] disabled:opacity-50 text-white font-medium text-sm rounded-md shadow-sm border border-[rgba(240,246,252,0.1)] transition-all cursor-pointer flex items-center justify-center gap-2 hover:shadow-[0_0_15px_rgba(35,134,54,0.3)]"
                >
                  {loading ? 'Authenticating...' : 'Sign In to Heimdall'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleMfaSubmit} className="space-y-4">
                <div className="text-center mb-4">
                  <div className="w-10 h-10 mx-auto mb-2 rounded-full bg-[#21262d] border border-[#30363d] flex items-center justify-center text-[#58a6ff]">
                    <KeyRound className="w-5 h-5" />
                  </div>
                  <h3 className="text-sm font-semibold text-white">Two-Factor Authentication</h3>
                  <p className="text-xs text-[#8b949e] mt-1">Enter the 6-digit TOTP code from your authenticator device.</p>
                </div>

                <div>
                  <input
                    id="mfaCode"
                    type="text"
                    placeholder="000000"
                    value={mfaCode}
                    onChange={(e) => setMfaCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    className="w-full h-11 text-center font-mono text-xl tracking-[0.4em] bg-[#0d1117] text-white border border-[#30363d] focus:border-[#58a6ff] focus:ring-1 focus:ring-[#58a6ff] rounded-md outline-none"
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-10 bg-[#238636] hover:bg-[#2ea043] text-white font-medium text-sm rounded-md transition-all cursor-pointer"
                >
                  {loading ? 'Verifying...' : 'Verify Token'}
                </button>

                <button
                  type="button"
                  onClick={() => setMfaRequired(false)}
                  className="w-full text-xs text-[#58a6ff] hover:underline cursor-pointer text-center pt-2"
                >
                  Cancel and return
                </button>
              </form>
            )
          ) : (
            <form onSubmit={handleRegister} className="space-y-4">
              <div>
                <label htmlFor="reg_user" className="block text-xs font-medium text-[#f0f6fc] mb-1.5 uppercase tracking-wider font-code">
                  Operator Handle
                </label>
                <input
                  id="reg_user"
                  type="text"
                  placeholder="OP-ALPHA"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                  className="w-full h-10 px-3 bg-[#0d1117] text-white border border-[#30363d] focus:border-[#58a6ff] focus:ring-1 focus:ring-[#58a6ff] rounded-md outline-none text-sm transition-all font-mono"
                />
              </div>

              <div>
                <label htmlFor="reg_email" className="block text-xs font-medium text-[#f0f6fc] mb-1.5 uppercase tracking-wider font-code">
                  Comms Address / Email
                </label>
                <input
                  id="reg_email"
                  type="email"
                  placeholder="operator@threatnexus.local"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="w-full h-10 px-3 bg-[#0d1117] text-white border border-[#30363d] focus:border-[#58a6ff] focus:ring-1 focus:ring-[#58a6ff] rounded-md outline-none text-sm transition-all font-mono"
                />
              </div>

              <div>
                <label htmlFor="reg_pwd" className="block text-xs font-medium text-[#f0f6fc] mb-1.5 uppercase tracking-wider font-code">
                  Passphrase
                </label>
                <input
                  id="reg_pwd"
                  type="password"
                  placeholder="••••••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="w-full h-10 px-3 bg-[#0d1117] text-white border border-[#30363d] focus:border-[#58a6ff] focus:ring-1 focus:ring-[#58a6ff] rounded-md outline-none text-sm transition-all font-mono"
                />
                <p className="text-[11px] text-[#8b949e] mt-1.5 flex items-center gap-1 font-sans">
                  <Lock className="w-3 h-3 text-[#8b949e]" />
                  Must be at least 8 characters with letters & digits.
                </p>
              </div>

              <button
                type="submit"
                disabled={loading || success}
                className="w-full h-10 mt-2 bg-[#238636] hover:bg-[#2ea043] active:bg-[#29903b] disabled:opacity-50 text-white font-medium text-sm rounded-md shadow-sm border border-[rgba(240,246,252,0.1)] transition-all cursor-pointer flex items-center justify-center gap-2 hover:shadow-[0_0_15px_rgba(35,134,54,0.3)]"
              >
                {loading ? 'Registering...' : 'Create Heimdall Account'}
              </button>
            </form>
          )}

          {/* Quick Switch Link */}
          <div className="mt-5 pt-4 border-t border-[#30363d] text-center text-xs text-[#8b949e]">
            {mode === 'login' ? (
              <>
                Unregistered SOC operator?{' '}
                <span
                  onClick={() => {
                    setMode('register');
                    navigate('/register');
                  }}
                  className="text-[#58a6ff] hover:underline cursor-pointer font-medium"
                >
                  Create an account →
                </span>
              </>
            ) : (
              <>
                Already have SOC clearance?{' '}
                <span
                  onClick={() => {
                    setMode('login');
                    navigate('/login');
                  }}
                  className="text-[#58a6ff] hover:underline cursor-pointer font-medium"
                >
                  Sign in →
                </span>
              </>
            )}
          </div>
        </div>

        {/* =========================================================================
            THE ANIMATED CYBER SENTINEL COMPANION (from GitHub Hero screenshot!)
            ========================================================================= */}
        <div className="mt-14 relative flex flex-col items-center">
          {/* Volumetric bottom glow light cone */}
          <div className="absolute -bottom-10 w-[380px] h-[180px] bg-gradient-to-t from-fuchsia-500/40 via-purple-600/20 to-transparent blur-3xl pointer-events-none rounded-t-full" />
          <div className="absolute -bottom-6 w-[200px] h-[90px] bg-fuchsia-400/30 blur-2xl pointer-events-none rounded-full animate-pulse-glow" />

          {/* Floating Companion Creature */}
          <div className="animate-float-companion relative z-10 group cursor-pointer">
            <div className="relative">
              {/* Outer soft aura */}
              <div className="absolute -inset-3 bg-gradient-to-r from-pink-500/40 via-purple-500/30 to-indigo-500/40 rounded-full blur-lg opacity-80 group-hover:opacity-100 transition-opacity" />

              {/* 3D Companion Vector */}
              <svg
                width="88"
                height="88"
                viewBox="0 0 100 100"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="relative z-10 drop-shadow-[0_12px_24px_rgba(217,70,239,0.55)] transition-transform duration-300 group-hover:scale-110"
              >
                <defs>
                  <linearGradient id="companionGrad" x1="20" y1="12" x2="80" y2="92" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#f472b6" />
                    <stop offset="40%" stopColor="#d946ef" />
                    <stop offset="85%" stopColor="#9333ea" />
                    <stop offset="100%" stopColor="#6366f1" />
                  </linearGradient>
                  <linearGradient id="innerSheen" x1="50" y1="18" x2="50" y2="60" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#fdf2f8" stopOpacity="0.85" />
                    <stop offset="100%" stopColor="#f472b6" stopOpacity="0" />
                  </linearGradient>
                </defs>

                {/* Left Ear Nub */}
                <path d="M 22 34 C 17 14 28 8 36 24 Z" fill="url(#companionGrad)" />
                <path d="M 24 31 C 21 18 28 14 33 24 Z" fill="#fbcfe8" opacity="0.65" />

                {/* Right Ear Nub */}
                <path d="M 78 34 C 83 14 72 8 64 24 Z" fill="url(#companionGrad)" />
                <path d="M 76 31 C 79 18 72 14 67 24 Z" fill="#fbcfe8" opacity="0.65" />

                {/* Body Form */}
                <path
                  d="M 50 18 C 26 18 16 38 18 64 C 20 84 35 94 50 94 C 65 94 80 84 82 64 C 84 38 74 18 50 18 Z"
                  fill="url(#companionGrad)"
                />

                {/* Head Specular Sheen */}
                <path
                  d="M 50 20 C 33 20 25 32 24 48 C 29 38 39 30 50 30 C 61 30 71 38 76 48 C 75 32 67 20 50 20 Z"
                  fill="url(#innerSheen)"
                />

                {/* Animated Blinking Eyes */}
                <g className="animate-mascot-blink">
                  {/* Left Eye */}
                  <ellipse cx="38" cy="54" rx="5.5" ry="7.5" fill="#1c0e33" />
                  <circle cx="36" cy="51.5" r="2.2" fill="#ffffff" />
                  <circle cx="40" cy="56.5" r="1.1" fill="#ffffff" />

                  {/* Right Eye */}
                  <ellipse cx="62" cy="54" rx="5.5" ry="7.5" fill="#1c0e33" />
                  <circle cx="60" cy="51.5" r="2.2" fill="#ffffff" />
                  <circle cx="64" cy="56.5" r="1.1" fill="#ffffff" />
                </g>

                {/* Cheerful Smile */}
                <path d="M 46 66 Q 50 70 54 66" stroke="#261040" strokeWidth="2.2" strokeLinecap="round" fill="none" />

                {/* Cheeks Glow */}
                <ellipse cx="28" cy="62" rx="4.5" ry="2.6" fill="#f43f5e" opacity="0.5" />
                <ellipse cx="72" cy="62" rx="4.5" ry="2.6" fill="#f43f5e" opacity="0.5" />

                {/* Mini Heimdall Core Insignia */}
                <path d="M 50 76 L 54 80 L 50 85 L 46 80 Z" fill="#ffffff" opacity="0.85" />
              </svg>
            </div>

            {/* Mascot Interactive Caption */}
            <div className="mt-3 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-[11px] text-purple-200/80 font-medium backdrop-blur-md opacity-0 group-hover:opacity-100 transition-opacity">
              Aegis // Heimdall AI Sentinel Companion
            </div>
          </div>
        </div>
      </main>

      {/* GitHub Minimal Footer */}
      <footer className="relative z-20 w-full max-w-7xl mx-auto px-6 py-8 border-t border-white/5 flex flex-col sm:flex-row items-center justify-between text-xs text-[#8b949e] gap-4">
        <div className="flex items-center gap-2">
          <span>© 2026 Heimdall Security Technologies, Inc.</span>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-6">
          <span className="hover:text-white transition-colors cursor-pointer">Terms of Service</span>
          <span className="hover:text-white transition-colors cursor-pointer">Privacy Notice</span>
          <span className="hover:text-white transition-colors cursor-pointer">Security Whitepaper</span>
          <span className="hover:text-white transition-colors cursor-pointer">API Docs</span>
          <span className="hover:text-white transition-colors cursor-pointer">SOC Mesh Status</span>
        </div>
      </footer>
    </div>
  );
}
