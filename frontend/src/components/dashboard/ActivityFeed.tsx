import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { Activity } from '@/hooks/useDashboard';
import { ShieldAlert, LogIn, Activity as ActivityIcon, ServerCrash } from 'lucide-react';

interface ActivityFeedProps {
  activities: Activity[];
}

const getIcon = (type: string) => {
  switch (type) {
    case 'Malware Detected':
      return <ShieldAlert className="text-destructive h-4 w-4" />;
    case 'Login Attempt':
      return <LogIn className="text-blue-400 h-4 w-4" />;
    case 'Port Scan':
      return <ActivityIcon className="text-yellow-400 h-4 w-4" />;
    case 'IP Blocked':
      return <ServerCrash className="text-emerald-500 h-4 w-4" />;
    default:
      return <ActivityIcon className="text-muted-foreground h-4 w-4" />;
  }
};

export function ActivityFeed({ activities }: ActivityFeedProps) {
  return (
    <Card className="glass-panel border-0 col-span-1 md:col-span-2 lg:col-span-3">
      <CardHeader>
        <CardTitle className="text-lg">Recent Activity</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {activities.map((activity) => (
            <div key={activity.id} className="flex items-start gap-4 border-b border-border/50 pb-4 last:border-0 last:pb-0">
              <div className="mt-1 bg-secondary/50 p-2 rounded-full">
                {getIcon(activity.type)}
              </div>
              <div className="flex-1 space-y-1">
                <p className="text-sm font-medium leading-none">{activity.type}</p>
                <p className="text-sm text-muted-foreground">Source: {activity.source}</p>
              </div>
              <div className="text-right">
                <div className="text-xs text-muted-foreground">
                  {new Date(activity.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </div>
                <div className={`text-xs font-semibold mt-1 ${activity.severity === 'Critical' ? 'text-destructive' : activity.severity === 'High' ? 'text-orange-500' : 'text-muted-foreground'}`}>
                  {activity.severity}
                </div>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
