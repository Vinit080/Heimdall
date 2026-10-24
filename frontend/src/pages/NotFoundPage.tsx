import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  Shield,
  AlertTriangle,
  Radio,
  ArrowLeft,
  Home,
  KeyRound,
  Terminal,
  Search,
  ExternalLink
} from 'lucide-react';
import { openCookiePreferences } from '@/components/common/CookieConsentBanner';

export default function NotFoundPage() {
  const navigate = useNavigate();
  const location = useLocation();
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

  return (
    <div className="min-h-screen bg-grid-hairline bg-background text-foreground dark selection:bg-white selection:text-black font-sans antialiased flex flex-col justify-between">
      {/* Top Aerospace Command Bar */}
      <header className="h-13 bg-white/85 dark:bg-[#070b12]/85 backdrop-blur-xl border-b border-border/80 flex items-center justify-between px-4 shrink-0 z-50 sticky top-0">
        <div className="flex items-center gap-4">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="relative w-7 h-7 flex items-center justify-center bg-slate-900 dark:bg-white text-white dark:text-black rounded-sm shadow-sm">
              <Shield className="w-4 h-4 fill-current" />
              <div className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 bg-rose-500 rounded-full animate-ping" />
              <div className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 bg-rose-500 rounded-full" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-sm tracking-wider font-code text-foreground dark:text-white">
                  HEIMDALL
                </span>
                <span className="text-[10px] font-mono px-1.5 py-0.2 bg-rose-500/20 text-rose-400 rounded-sm border border-rose-500/40">
                  ERR 404
                </span>
              </div>
              <p className="text-[9px] font-mono tracking-widest text-muted-foreground uppercase leading-none">
                ROUTING ANOMALY // VECTOR UNRESOLVED
              </p>
            </div>
          </Link>
        </div>

        {/* Center Live Telemetry */}
        <div className="hidden lg:flex items-center gap-6 font-mono text-[11px] text-muted-foreground tracking-wider">
          <div className="flex items-center gap-2 bg-secondary/50 px-2.5 py-1 rounded-sm border border-border/60">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-500" />
            </span>
            <span className="text-foreground dark:text-slate-200 font-semibold">CARRIER SIGNAL: DISCONNECTED</span>
          </div>

          <div className="flex items-center gap-1.5">
            <Radio className="w-3.5 h-3.5 text-amber-500 animate-pulse" />
            <span className="text-amber-600 dark:text-amber-400 font-semibold">DEFCON 2 // STANDBY</span>
          </div>

          <div className="flex items-center gap-1.5 font-mono text-muted-foreground">
            <span>CHRONO:</span>
            <span className="text-foreground dark:text-slate-200 font-bold">{utcTime || '00:00:00 UTC'}</span>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="h-8 px-3 text-xs font-mono font-semibold tracking-wider uppercase bg-secondary text-foreground hover:bg-secondary/80 border border-border/80 rounded-sm shadow-sm transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>STEP BACK</span>
          </button>
          <Link
            to="/login"
            className="h-8 px-3.5 text-xs font-mono font-semibold tracking-wider uppercase bg-white text-black hover:bg-slate-200 rounded-sm shadow-sm transition-all flex items-center gap-1.5"
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span>CONSOLE</span>
          </Link>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 flex items-center justify-center px-4 sm:px-6 lg:px-8 py-16">
        <div className="max-w-2xl w-full text-center space-y-8">
          {/* Badge & Big 404 HUD */}
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 bg-rose-500/10 border border-rose-500/30 px-3 py-1 rounded-sm text-xs font-mono text-rose-400 uppercase tracking-widest">
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>NAVIGATION TELEMETRY OUT OF BOUNDS</span>
            </div>

            <div className="relative select-none">
              <div className="text-7xl sm:text-9xl font-black font-code tracking-tighter text-slate-800 dark:text-slate-900/80 absolute inset-0 -top-3 sm:-top-5 blur-[1px]">
                404
              </div>
              <h1 className="relative text-6xl sm:text-8xl font-black font-code tracking-tighter text-foreground drop-shadow-md">
                404
              </h1>
            </div>

            <p className="text-base sm:text-lg font-bold font-code text-foreground uppercase tracking-wide">
              Requested Sector Does Not Exist
            </p>
            <p className="text-xs sm:text-sm text-muted-foreground font-mono max-w-md mx-auto leading-relaxed">
              The endpoint or intelligence ledger you attempted to access is either decommissioned, restricted to higher clearance levels, or never deployed.
            </p>
          </div>

          {/* Diagnostic Console Box */}
          <div className="text-left p-4 sm:p-5 rounded-sm bg-card/90 border border-border/80 shadow-2xl font-mono text-xs space-y-2">
            <div className="flex items-center justify-between pb-2 border-b border-border/60 text-[10px] text-muted-foreground uppercase">
              <span className="flex items-center gap-1.5 text-foreground">
                <Terminal className="w-3.5 h-3.5 text-emerald-400" />
                <span>TERMINAL RECONNAISSANCE // DIAGNOSTIC TRACE</span>
              </span>
              <span className="text-rose-400 font-bold">STATUS 404 NOT_FOUND</span>
            </div>

            <div className="space-y-1 text-muted-foreground text-[11px] pt-1">
              <div>
                <span className="text-slate-500">REQUEST_PATH:</span>{' '}
                <span className="text-foreground font-bold bg-secondary/50 px-1.5 py-0.5 rounded">
                  {location.pathname || '/unresolved'}
                </span>
              </div>
              <div>
                <span className="text-slate-500">ROUTER_STATUS:</span>{' '}
                <span className="text-rose-400">UNMATCHED_IN_DISPATCH_TABLE</span>
              </div>
              <div>
                <span className="text-slate-500">SYSTEM_TIME:</span>{' '}
                <span className="text-slate-300">{new Date().toISOString()}</span>
              </div>
              <div>
                <span className="text-slate-500">SAFE_HARBOR:</span>{' '}
                <span className="text-emerald-400">SESSION PROTECTED // NO REPUTATION PENALTY</span>
              </div>
            </div>
          </div>

          {/* Re-routing Quick Actions */}
          <div className="space-y-3">
            <div className="text-[10px] font-mono text-muted-foreground uppercase tracking-widest">
              AUTHORIZED SECTOR RE-ROUTING
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 font-mono text-xs text-left">
              <Link
                to="/"
                className="p-3.5 rounded-sm bg-secondary/40 hover:bg-secondary/80 border border-border/80 hover:border-slate-400 transition-all flex items-center justify-between group"
              >
                <div className="flex items-center gap-2.5">
                  <Home className="w-4 h-4 text-foreground" />
                  <div>
                    <div className="font-bold text-foreground uppercase">Platform Launchpage</div>
                    <div className="text-[10px] text-muted-foreground font-sans">Main threat matrix overview</div>
                  </div>
                </div>
                <span className="text-muted-foreground group-hover:text-foreground">&rarr;</span>
              </Link>

              <Link
                to="/login"
                className="p-3.5 rounded-sm bg-secondary/40 hover:bg-secondary/80 border border-border/80 hover:border-slate-400 transition-all flex items-center justify-between group"
              >
                <div className="flex items-center gap-2.5">
                  <KeyRound className="w-4 h-4 text-foreground" />
                  <div>
                    <div className="font-bold text-foreground uppercase">SOC Command Console</div>
                    <div className="text-[10px] text-muted-foreground font-sans">Operator authenticated portal</div>
                  </div>
                </div>
                <span className="text-muted-foreground group-hover:text-foreground">&rarr;</span>
              </Link>

              <Link
                to="/demo"
                className="p-3.5 rounded-sm bg-secondary/40 hover:bg-secondary/80 border border-border/80 hover:border-slate-400 transition-all flex items-center justify-between group"
              >
                <div className="flex items-center gap-2.5">
                  <Terminal className="w-4 h-4 text-foreground" />
                  <div>
                    <div className="font-bold text-foreground uppercase">Interactive Live Sandbox</div>
                    <div className="text-[10px] text-muted-foreground font-sans">Live simulation evaluation</div>
                  </div>
                </div>
                <span className="text-muted-foreground group-hover:text-foreground">&rarr;</span>
              </Link>

              <Link
                to="/tools/ioc-lookup"
                className="p-3.5 rounded-sm bg-secondary/40 hover:bg-secondary/80 border border-border/80 hover:border-slate-400 transition-all flex items-center justify-between group"
              >
                <div className="flex items-center gap-2.5">
                  <Search className="w-4 h-4 text-foreground" />
                  <div>
                    <div className="font-bold text-foreground uppercase">Public IOC Lookup</div>
                    <div className="text-[10px] text-muted-foreground font-sans">Threat intelligence search</div>
                  </div>
                </div>
                <span className="text-muted-foreground group-hover:text-foreground">&rarr;</span>
              </Link>
            </div>
          </div>

          <div className="text-xs font-mono text-muted-foreground">
            Encountering persistent access rejections?{' '}
            <a
              href="https://support.heimdall.bond"
              target="_blank"
              rel="noreferrer"
              className="text-foreground hover:underline inline-flex items-center gap-1"
            >
              <span>Submit inquiry to Heimdall Helpdesk</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>
      </main>

      {/* Standardized Legal Footer */}
      <footer className="border-t border-border/80 bg-card/60 py-6 text-xs font-mono text-muted-foreground mt-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Shield className="w-3.5 h-3.5 text-foreground" />
            <span className="text-foreground uppercase tracking-wider font-bold">HEIMDALL DEFENSE PLATFORM</span>
            <span>// ANOMALY RECOVERY</span>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-[11px]">
            <Link to="/agreement" className="hover:text-foreground transition-colors uppercase">User Agreement</Link>
            <span>•</span>
            <Link to="/terms" className="hover:text-foreground transition-colors uppercase">Terms of Service</Link>
            <span>•</span>
            <Link to="/privacy" className="hover:text-foreground transition-colors uppercase">Privacy Policy</Link>
            <span>•</span>
            <Link to="/data-usage" className="hover:text-foreground transition-colors uppercase">Data Usage</Link>
            <span>•</span>
            <Link to="/security" className="hover:text-foreground transition-colors uppercase">Security</Link>
            <span>•</span>
            <button type="button" onClick={openCookiePreferences} className="hover:text-foreground transition-colors uppercase cursor-pointer">
              Cookie Preferences
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
