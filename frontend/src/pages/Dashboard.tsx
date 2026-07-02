import { useDashboardStats, useDashboardActivity } from '@/hooks/useDashboard';
import { StatCard } from '@/components/dashboard/StatCard';
import { ActivityFeed } from '@/components/dashboard/ActivityFeed';
import { ThreatChart } from '@/components/dashboard/ThreatChart';
import { CountriesChart } from '@/components/dashboard/CountriesChart';
import { ShieldAlert, ShieldCheck, Activity, Globe, Loader2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { io, Socket } from 'socket.io-client';

export default function Dashboard() {
  const { data: stats, isLoading: statsLoading, isError: statsError } = useDashboardStats();
  const { data: activity, isLoading: activityLoading, isError: activityError } = useDashboardActivity();
  
  const [liveActivities, setLiveActivities] = useState<any[]>([]);

  useEffect(() => {
    if (activity?.activities) {
      setLiveActivities(activity.activities);
    }
  }, [activity]);

  useEffect(() => {
    // Use relative URL - Nginx proxies /socket.io/ to the backend in production.
    // In local dev, VITE_SOCKET_URL can be set to http://localhost:5000
    const socketUrl = import.meta.env.VITE_SOCKET_URL || window.location.origin;
    const socket: Socket = io(socketUrl, { path: '/socket.io/' });
    
    socket.on('connect', () => {
      console.log('Connected to WebSocket telemetry stream');
    });

    socket.on('new_threat_log', (log) => {
      console.log('Received live threat log:', log);
      // Map Kafka log to Activity schema
      const newActivity = {
        id: Math.random().toString(),
        type: 'alert',
        title: `${log.threat_type} detected`,
        description: `Source IP: ${log.source_ip} -> Port: ${log.destination_port}`,
        time: 'Just now'
      };
      setLiveActivities((prev) => [newActivity, ...prev].slice(0, 10)); // Keep top 10
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  if (statsLoading || activityLoading) {
    return (
      <div className="flex h-[80vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <span className="ml-2 text-muted-foreground">Loading SOC Dashboard...</span>
      </div>
    );
  }

  if (statsError || activityError || !stats || !activity) {
    return (
      <div className="flex h-[80vh] items-center justify-center">
        <div className="text-destructive flex items-center">
          <ShieldAlert className="h-6 w-6 mr-2" />
          <span>Failed to load dashboard data. Ensure backend is running.</span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-foreground flex items-center gap-2">
            Dashboard Overview
          </h2>
          <p className="text-muted-foreground mt-1">
            Real-time threat landscape and system status.
          </p>
        </div>
      </div>
      
      {/* Top Stats Row */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard 
          title="Threat Score" 
          value={stats.threatScore}
          icon={<ShieldAlert className="h-4 w-4" />}
          valueClassName={stats.threatScore > 80 ? "text-destructive" : "text-yellow-500"}
          description={stats.threatScore > 80 ? "Critical risk level detected" : "Elevated risk level"}
        />
        <StatCard 
          title="Today's Incidents" 
          value={stats.todaysIncidents}
          icon={<Activity className="h-4 w-4" />}
          description="+12% from yesterday"
        />
        <StatCard 
          title="Malicious IPs Blocked" 
          value={stats.maliciousIps}
          icon={<Globe className="h-4 w-4" />}
          description="In the last 24 hours"
        />
        <StatCard 
          title="API Status" 
          value={stats.apiStatus}
          icon={<ShieldCheck className="h-4 w-4" />}
          valueClassName="text-emerald-500"
          description={`Response time: ${stats.responseTime}`}
        />
      </div>

      {/* Charts & Activity Row */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-6">
        <ThreatChart data={activity.chartData} />
        <CountriesChart data={activity.countriesData} />
        <ActivityFeed activities={liveActivities} />
      </div>
    </div>
  );
}
