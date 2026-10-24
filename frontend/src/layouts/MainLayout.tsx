import { Outlet, useNavigate, useLocation } from 'react-router-dom'
import { useAuthStore } from '@/store/authStore'
import { Button } from '@/components/ui/button'
import { 
  Shield, 
  Moon, 
  Sun, 
  Monitor, 
  Terminal, 
  Bot, 
  LayoutDashboard, 
  AlertOctagon, 
  Activity, 
  Radar, 
  Network, 
  Key, 
  Sliders, 
  LogOut,
  Radio,
  FileCode,
  Lock,
  Share2
} from 'lucide-react'
import { useEffect, useCallback, useState } from 'react'

export default function MainLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const logout = useAuthStore((state) => state.logout);
  const user = useAuthStore((state) => state.user);
  const isAdmin = user?.role === 'Admin';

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

  const handleLogout = useCallback(() => {
    logout();
    navigate('/login');
  }, [logout, navigate]);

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

  useEffect(() => {
    let timeoutId: ReturnType<typeof setTimeout> | null = null;
    
    const resetTimeout = () => {
      if (timeoutId) clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        alert("Session expired due to inactivity.");
        handleLogout();
      }, 900000);
    };

    const events = ['mousemove', 'keydown', 'wheel', 'mousedown', 'touchstart'];
    events.forEach(e => window.addEventListener(e, resetTimeout));
    resetTimeout();
    
    return () => {
      events.forEach(e => window.removeEventListener(e, resetTimeout));
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, [handleLogout]);

  const isActive = (path: string) => {
    if (path === '/dashboard') return location.pathname === '/dashboard' || location.pathname === '/';
    return location.pathname.startsWith(path);
  };

  const navClass = (path: string) => `
    group relative flex items-center gap-2.5 px-3 py-2 text-xs font-mono tracking-wider uppercase transition-all duration-200 rounded-sm cursor-pointer select-none
    ${isActive(path) 
      ? 'bg-slate-200/90 dark:bg-slate-800/80 text-foreground dark:text-white font-semibold shadow-sm border-l-2 border-primary dark:border-white' 
      : 'text-muted-foreground hover:bg-slate-100/70 dark:hover:bg-slate-800/40 hover:text-foreground dark:hover:text-slate-200 border-l-2 border-transparent'
    }
  `;

  return (
    <div className="min-h-screen flex flex-col w-full bg-grid-hairline bg-background text-foreground selection:bg-slate-800 selection:text-white dark:selection:bg-white dark:selection:text-black">
      {/* Top Aerospace Command Bar */}
      <header className="h-13 bg-white/85 dark:bg-[#070b12]/85 backdrop-blur-xl border-b border-border/80 flex items-center justify-between px-4 shrink-0 z-20">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2.5 cursor-pointer" onClick={() => navigate('/dashboard')}>
            {/* Geometric High-Tech Shield Emblem */}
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
                AEROSPACE SOC // NODE-ALPHA
              </p>
            </div>
          </div>
        </div>

        {/* Center Live Telemetry Status */}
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
            <span>{user?.username || 'ANALYST'} [CLEARANCE-IV]</span>
          </div>

          {/* Light / Dark Mode Tactical Switcher */}
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={() => setIsDark(!isDark)} 
            className="h-8 w-8 text-muted-foreground hover:text-foreground hover:bg-secondary/70 transition-colors"
            title={isDark ? "Switch to High-Precision Light Lab" : "Switch to Deep Space Dark"}
          >
            {isDark ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-slate-700" />}
          </Button>

          <Button 
            variant="outline" 
            size="sm" 
            onClick={handleLogout} 
            className="h-8 px-3 text-xs font-mono font-medium tracking-wider uppercase border-border/80 hover:bg-destructive/10 hover:text-destructive hover:border-destructive/30 transition-all rounded-sm"
          >
            <LogOut className="h-3.5 w-3.5 mr-1.5" /> LOGOUT
          </Button>
        </div>
      </header>

      {/* Main Body Shell */}
      <div className="flex flex-1 overflow-hidden relative">
        {/* Tactical Command Rail (Sidebar) */}
        <aside className="w-64 border-r border-border/80 bg-white/70 dark:bg-[#070b12]/80 backdrop-blur-xl p-3 hidden md:flex flex-col justify-between shrink-0 select-none">
          <nav className="space-y-4">
            {/* Group 01: Command */}
            <div className="space-y-1">
              <div className="px-3 py-1 font-mono text-[9px] font-bold text-muted-foreground/70 uppercase tracking-[0.2em]">
                // 01 COMMAND
              </div>
              <div className={navClass('/dashboard')} onClick={() => navigate('/dashboard')}>
                <LayoutDashboard className="h-3.5 w-3.5 shrink-0" />
                <span>Dashboard</span>
              </div>
              <div className={navClass('/cases')} onClick={() => navigate('/cases')}>
                <AlertOctagon className="h-3.5 w-3.5 shrink-0" />
                <span>Incidents & Cases</span>
              </div>
            </div>

            {/* Group 02: Intelligence */}
            <div className="space-y-1">
              <div className="px-3 py-1 font-mono text-[9px] font-bold text-muted-foreground/70 uppercase tracking-[0.2em]">
                // 02 INTELLIGENCE
              </div>
              <div className={navClass('/intelligence/iocs')} onClick={() => navigate('/intelligence/iocs')}>
                <Activity className="h-3.5 w-3.5 shrink-0" />
                <span>Threat Feed (IoCs)</span>
              </div>
              <div className={navClass('/intelligence/mitre')} onClick={() => navigate('/intelligence/mitre')}>
                <Radar className="h-3.5 w-3.5 shrink-0" />
                <span>MITRE ATT&CK Matrix</span>
              </div>
              <div className={navClass('/intelligence/graph')} onClick={() => navigate('/intelligence/graph')}>
                <Share2 className="h-3.5 w-3.5 text-red-500 dark:text-red-400 shrink-0" />
                <span>Attack Graph & Radius</span>
              </div>
              <div className={navClass('/intelligence/honeypot')} onClick={() => navigate('/intelligence/honeypot')}>
                <Network className="h-3.5 w-3.5 shrink-0" />
                <span>Honeypot & Deception</span>
              </div>
              <div className={navClass('/intelligence/fleet')} onClick={() => navigate('/intelligence/fleet')}>
                <Monitor className="h-3.5 w-3.5 shrink-0" />
                <span>Fleet Manager & EDR</span>
              </div>
              <div className={navClass('/intelligence/map')} onClick={() => navigate('/intelligence/map')}>
                <Radio className="h-3.5 w-3.5 text-red-500 shrink-0" />
                <span>Cyber Warfare Map</span>
              </div>
              <div className={navClass('/intelligence/sandbox')} onClick={() => navigate('/intelligence/sandbox')}>
                <FileCode className="h-3.5 w-3.5 shrink-0" />
                <span>Global Sandbox</span>
              </div>
            </div>

            {/* Group 03: Operations */}
            <div className="space-y-1">
              <div className="px-3 py-1 font-mono text-[9px] font-bold text-muted-foreground/70 uppercase tracking-[0.2em]">
                // 03 OPERATIONS
              </div>
              <div className={navClass('/intelligence/virtual-soc')} onClick={() => navigate('/intelligence/virtual-soc')}>
                <Bot className="h-3.5 w-3.5 text-primary shrink-0" />
                <span>Virtual AI Floor</span>
              </div>
              <div className={navClass('/hunting')} onClick={() => navigate('/hunting')}>
                <Terminal className="h-3.5 w-3.5 shrink-0" />
                <span>Threat Hunting (HQL)</span>
              </div>
            </div>

            {/* Group 04: Configuration */}
            <div className="space-y-1">
              <div className="px-3 py-1 font-mono text-[9px] font-bold text-muted-foreground/70 uppercase tracking-[0.2em]">
                // 04 SYSTEM CONFIG
              </div>
              <div className={navClass('/settings/api-keys')} onClick={() => navigate('/settings/api-keys')}>
                <Key className="h-3.5 w-3.5 shrink-0" />
                <span>API Access Keys</span>
              </div>
              <div className={navClass('/settings/integrations')} onClick={() => navigate('/settings/integrations')}>
                <Sliders className="h-3.5 w-3.5 shrink-0" />
                <span>Integrations</span>
              </div>
              {isAdmin && (
                <div className={navClass('/settings/admin')} onClick={() => navigate('/settings/admin')}>
                  <Shield className="h-3.5 w-3.5 shrink-0" />
                  <span>Admin Console</span>
                </div>
              )}
            </div>
          </nav>

          {/* Tactical Bottom Node Sentinel */}
          <div className="p-3 bg-secondary/30 rounded border border-border/50 text-[11px] font-mono space-y-1.5">
            <div className="flex items-center justify-between text-muted-foreground">
              <span>NODE STATUS</span>
              <span className="text-emerald-500 font-bold">ARMORED</span>
            </div>
            <div className="h-1 w-full bg-secondary rounded-full overflow-hidden">
              <div className="h-full bg-primary/70 dark:bg-white/70 w-[88%]"></div>
            </div>
            <div className="text-[10px] text-muted-foreground flex justify-between">
              <span>SECTOR: 09</span>
              <span>ENC: AES-256</span>
            </div>
          </div>
        </aside>

        {/* Content Outlet */}
        <main className="flex-1 overflow-y-auto p-6 relative">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
