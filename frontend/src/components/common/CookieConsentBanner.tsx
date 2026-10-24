import { useState, useEffect } from 'react';
import { Shield, Cookie, Check, X, Settings2 } from 'lucide-react';

interface CookiePreferences {
  necessary: boolean;
  analytics: boolean;
  timestamp: string;
}

const STORAGE_KEY = 'heimdall_cookie_consent';

export function openCookiePreferences() {
  window.dispatchEvent(new Event('heimdall-open-cookie-settings'));
}

export default function CookieConsentBanner() {
  const [visible, setVisible] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [analyticsAllowed, setAnalyticsAllowed] = useState(true);

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) {
      // Delay slightly for smooth appearance
      const timer = setTimeout(() => setVisible(true), 1000);
      return () => clearTimeout(timer);
    } else {
      try {
        const parsed: CookiePreferences = jsonParse(saved);
        setAnalyticsAllowed(Boolean(parsed.analytics));
      } catch {
        setVisible(true);
      }
    }
  }, []);

  useEffect(() => {
    const handleOpenSettings = () => {
      setShowModal(true);
      setVisible(true);
    };
    window.addEventListener('heimdall-open-cookie-settings', handleOpenSettings);
    return () => window.removeEventListener('heimdall-open-cookie-settings', handleOpenSettings);
  }, []);

  const jsonParse = (val: string) => {
    try {
      return JSON.parse(val);
    } catch {
      return {};
    }
  };

  const saveConsent = (analytics: boolean) => {
    const prefs: CookiePreferences = {
      necessary: true,
      analytics,
      timestamp: new Date().toISOString()
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    setAnalyticsAllowed(analytics);
    setVisible(false);
    setShowModal(false);
  };

  if (!visible && !showModal) return null;

  return (
    <>
      {/* Floating Bottom Banner */}
      {!showModal && visible && (
        <aside
          role="region"
          aria-label="Cookie consent banner"
          className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:max-w-lg z-50 animate-in fade-in slide-in-from-bottom-5 duration-300"
        >
          <div className="p-4 sm:p-5 rounded-sm bg-card/95 backdrop-blur-md border border-border/90 shadow-2xl space-y-3 font-sans">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-sm bg-secondary flex items-center justify-center shrink-0 border border-border/80">
                <Cookie className="w-4 h-4 text-foreground" />
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <h4 className="text-xs font-bold font-code uppercase tracking-wider text-foreground">
                    Telemetry &amp; Privacy Notice
                  </h4>
                  <span className="text-[9px] font-mono uppercase px-1.5 py-0.2 bg-secondary text-muted-foreground rounded-sm border border-border/60">
                    GDPR / ePrivacy
                  </span>
                </div>
                <p className="text-[11px] text-muted-foreground mt-1 leading-relaxed">
                  Heimdall uses strictly necessary authentication cookies and platform telemetry diagnostics to maintain SOC security. We do not sell data or deploy advertising trackers.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-1 font-mono text-xs">
              <button
                type="button"
                onClick={() => setShowModal(true)}
                className="h-8 px-3 rounded-sm border border-border/80 bg-secondary/40 hover:bg-secondary text-foreground text-[11px] uppercase tracking-wider flex items-center gap-1.5 transition-colors"
              >
                <Settings2 className="w-3 h-3 text-muted-foreground" />
                <span>Customize</span>
              </button>
              <button
                type="button"
                onClick={() => saveConsent(false)}
                className="h-8 px-3 rounded-sm border border-border/80 bg-secondary/40 hover:bg-secondary text-foreground text-[11px] uppercase tracking-wider transition-colors"
              >
                Essential Only
              </button>
              <button
                type="button"
                onClick={() => saveConsent(true)}
                className="h-8 px-3.5 rounded-sm bg-white text-black hover:bg-slate-200 font-bold text-[11px] uppercase tracking-wider shadow-sm transition-colors"
              >
                Accept All
              </button>
            </div>
          </div>
        </aside>
      )}

      {/* Preferences Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-lg p-6 rounded-sm bg-card border border-border/90 shadow-2xl space-y-5 font-sans">
            <div className="flex items-center justify-between pb-3 border-b border-border/80">
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-foreground" />
                <h3 className="text-sm font-bold font-code uppercase tracking-wider text-foreground">
                  Cookie &amp; Telemetry Settings
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1 text-muted-foreground hover:text-foreground rounded-sm"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-muted-foreground leading-relaxed">
              Configure how Heimdall handles session state and diagnostic telemetry. Strictly necessary cookies cannot be disabled as they are required for secure SOC operations.
            </p>

            <div className="space-y-3 font-mono text-xs">
              {/* Category 1: Strictly Necessary */}
              <div className="p-3.5 rounded-sm bg-secondary/30 border border-border/80 flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-foreground text-xs uppercase">Strictly Necessary</span>
                    <span className="text-[9px] px-1.5 py-0.2 bg-emerald-950 text-emerald-400 border border-emerald-700/60 rounded-sm">
                      ALWAYS ACTIVE
                    </span>
                  </div>
                  <p className="text-[11px] text-muted-foreground font-sans leading-normal">
                    JWT authentication tokens, CSRF validation, user authorization states, and UI theme preferences.
                  </p>
                </div>
                <div className="h-5 w-5 rounded-sm bg-secondary flex items-center justify-center shrink-0 border border-border">
                  <Check className="w-3.5 h-3.5 text-foreground" />
                </div>
              </div>

              {/* Category 2: Platform Analytics & Diagnostics */}
              <div className="p-3.5 rounded-sm bg-secondary/30 border border-border/80 flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-foreground text-xs uppercase">Performance &amp; Diagnostics</span>
                    <span className="text-[9px] px-1.5 py-0.2 bg-secondary text-muted-foreground border border-border/60 rounded-sm">
                      OPTIONAL
                    </span>
                  </div>
                  <p className="text-[11px] text-muted-foreground font-sans leading-normal">
                    Real-time WebSocket latency metrics, connection stability diagnostics, and honeypot ingestion benchmarks.
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer shrink-0 mt-0.5">
                  <input
                    type="checkbox"
                    checked={analyticsAllowed}
                    onChange={(e) => setAnalyticsAllowed(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-8 h-4 bg-secondary peer-focus:outline-none rounded-sm peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-muted-foreground after:border-border after:border after:rounded-sm after:h-3 after:w-3 after:transition-all peer-checked:bg-white peer-checked:after:bg-black" />
                </label>
              </div>
            </div>

            <div className="pt-2 flex items-center justify-end gap-2.5 font-mono text-xs border-t border-border/80">
              <button
                type="button"
                onClick={() => saveConsent(false)}
                className="h-8 px-3 rounded-sm border border-border/80 bg-secondary/40 hover:bg-secondary text-foreground text-[11px] uppercase tracking-wider transition-colors"
              >
                Reject Non-Essential
              </button>
              <button
                type="button"
                onClick={() => saveConsent(analyticsAllowed)}
                className="h-8 px-4 rounded-sm bg-white text-black hover:bg-slate-200 font-bold text-[11px] uppercase tracking-wider shadow-sm transition-colors"
              >
                Save Preferences
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
