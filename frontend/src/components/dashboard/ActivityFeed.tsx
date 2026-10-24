import type { Activity } from '@/hooks/useDashboard';
import { ShieldAlert, LogIn, Activity as ActivityIcon, ServerCrash, Radio } from 'lucide-react';

interface ActivityFeedProps {
  activities: Activity[];
}

const getIcon = (type: string) => {
  switch (type) {
    case 'Malware Detected':
      return <ShieldAlert className="text-rose-500 h-3.5 w-3.5" />;
    case 'Login Attempt':
      return <LogIn className="text-blue-500 dark:text-blue-400 h-3.5 w-3.5" />;
    case 'Port Scan':
      return <ActivityIcon className="text-amber-500 h-3.5 w-3.5" />;
    case 'IP Blocked':
      return <ServerCrash className="text-emerald-500 h-3.5 w-3.5" />;
    default:
      return <ActivityIcon className="text-muted-foreground h-3.5 w-3.5" />;
  }
};

export function ActivityFeed({ activities }: ActivityFeedProps) {
  return (
    <div className="glass-panel tactical-corner p-5 col-span-1 md:col-span-2 lg:col-span-3 flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-border/60 mb-4">
        <div className="flex items-center gap-2">
          <Radio className="h-4 w-4 text-emerald-500" />
          <h3 className="font-code text-xs font-bold uppercase tracking-wider text-foreground">
            LIVE TELEMETRY // STREAM
          </h3>
        </div>
        <div className="flex items-center gap-2 font-mono text-[10px] text-muted-foreground">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
          <span>BUFFER: {activities.length} EVENTS</span>
        </div>
      </div>

      {/* Stream List */}
      <div className="space-y-2 flex-1 overflow-y-auto max-h-[320px] pr-1">
        {activities.length === 0 ? (
          <div className="h-32 flex items-center justify-center font-mono text-xs text-muted-foreground">
            NO ACTIVE INTRUSIONS RECORDED
          </div>
        ) : (
          activities.map((activity) => (
            <div 
              key={activity.id} 
              className="group flex items-center justify-between p-2.5 rounded bg-secondary/30 hover:bg-secondary/60 transition-colors border border-border/40 text-xs font-mono"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="p-1.5 rounded bg-background shrink-0 border border-border/50">
                  {getIcon(activity.type)}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-foreground truncate">{activity.type}</span>
                    <span className="text-[10px] text-muted-foreground truncate hidden sm:inline">[{activity.source}]</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                  activity.severity === 'Critical' 
                    ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/30' 
                    : activity.severity === 'High' 
                    ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30' 
                    : 'bg-slate-200/60 dark:bg-slate-800/60 text-muted-foreground border border-border/40'
                }`}>
                  {activity.severity}
                </span>
                <span className="text-[10px] text-muted-foreground font-mono">
                  {new Date(activity.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                </span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
