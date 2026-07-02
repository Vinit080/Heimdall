import { Outlet, useNavigate } from 'react-router-dom'
import { useAuthStore } from '@/store/authStore'
import { Button } from '@/components/ui/button'

export default function MainLayout() {
  const navigate = useNavigate();
  const logout = useAuthStore((state) => state.logout);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen flex flex-col w-full bg-background">
      <header className="h-16 border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 flex items-center justify-between px-6">
        <h1 className="font-bold text-xl text-primary flex items-center gap-2">
          <span className="text-2xl">🛡️</span> Heimdall
        </h1>
        <Button variant="outline" size="sm" onClick={handleLogout}>
          Logout
        </Button>
      </header>
      <div className="flex flex-1 overflow-hidden">
        <aside className="w-64 border-r border-border/40 bg-card/30 p-4 hidden md:block">
          <nav className="space-y-2 text-sm text-muted-foreground">
            <div 
              className="px-3 py-2 text-foreground font-medium hover:bg-secondary/50 rounded-md cursor-pointer transition-colors"
              onClick={() => navigate('/dashboard')}
            >
              Dashboard
            </div>
            <div 
              className="px-3 py-2 text-foreground font-medium hover:bg-secondary/50 rounded-md cursor-pointer transition-colors"
              onClick={() => navigate('/cases')}
            >
              Cases
            </div>
            <div className="pt-4 pb-2 px-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Intelligence
            </div>
            <div 
              className="px-3 py-2 text-foreground font-medium hover:bg-secondary/50 rounded-md cursor-pointer transition-colors flex items-center gap-2"
              onClick={() => navigate('/intelligence/iocs')}
            >
              IOC Management
            </div>
            <div 
              className="px-3 py-2 text-foreground font-medium hover:bg-secondary/50 rounded-md cursor-pointer transition-colors flex items-center gap-2"
              onClick={() => navigate('/intelligence/cve')}
            >
              Vulnerability DB
            </div>
            <div 
              className="px-3 py-2 text-foreground font-medium hover:bg-secondary/50 rounded-md cursor-pointer transition-colors flex items-center gap-2"
              onClick={() => navigate('/intelligence/mitre')}
            >
              MITRE ATT&CK
            </div>
            <div 
              className="px-3 py-2 text-foreground font-medium hover:bg-secondary/50 rounded-md cursor-pointer transition-colors flex items-center gap-2 text-indigo-400"
              onClick={() => navigate('/intelligence/ai-analysis')}
            >
              AI Analysis
            </div>
            <div 
              className="px-3 py-2 text-foreground font-medium hover:bg-secondary/50 rounded-md cursor-pointer transition-colors flex items-center gap-2 text-cyan-400"
              onClick={() => navigate('/intelligence/honeypot')}
            >
              Honeypot Monitor
            </div>
            {/* Additional navigation will be added in future phases */}
          </nav>
        </aside>
        <main className="flex-1 overflow-y-auto p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
