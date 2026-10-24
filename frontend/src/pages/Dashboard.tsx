import { useDashboardStats, useDashboardActivity } from '@/hooks/useDashboard';
import { StatCard } from '@/components/dashboard/StatCard';
import { ActivityFeed } from '@/components/dashboard/ActivityFeed';
import { ThreatChart } from '@/components/dashboard/ThreatChart';
import { CountriesChart } from '@/components/dashboard/CountriesChart';
import { GlobalThreatMap } from '@/components/dashboard/GlobalThreatMap';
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
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 animate-in fade-in slide-in-from-top-4 duration-500 border-b border-border/80 pb-5">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span className="text-[10px] font-mono tracking-widest text-emerald-600 dark:text-emerald-400 font-bold uppercase">
              DEFENSE GRID ACTIVE // REAL-TIME INGESTION
            </span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground uppercase font-code">
            COMMAND DASHBOARD // TELEMETRY
          </h2>
          <p className="text-muted-foreground mt-1 font-mono text-xs tracking-wider">
            Continuous threat surveillance, sensor honeypots, and fleet telemetry stream.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="telemetry-chip">
            <span className="text-muted-foreground">SENSORS:</span>
            <span className="text-foreground font-bold">{stats.onlineSensors ?? 0} ONLINE</span>
          </div>
          <div className="telemetry-chip">
            <span className="text-muted-foreground">LATENCY:</span>
            <span className="text-foreground font-bold">{stats.responseTime || '12ms'}</span>
          </div>
        </div>
      </div>
      
      {/* Top Stats Row */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 animate-in fade-in slide-in-from-bottom-4 duration-700 delay-150 fill-mode-both">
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
          description={stats.incidentDelta || "Real-time 24h Telemetry"}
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

      {/* Map & Countries Row */}
      <div className="grid gap-4 md:grid-cols-1 lg:grid-cols-3 animate-in fade-in slide-in-from-bottom-4 duration-700 delay-300 fill-mode-both">
        <div className="lg:col-span-2 min-h-[400px]">
          <GlobalThreatMap data={activity.countriesData} />
        </div>
        <div className="lg:col-span-1">
          <CountriesChart data={activity.countriesData} />
        </div>
      </div>

      {/* Charts & Activity Row */}
      <div className="grid gap-4 md:grid-cols-1 lg:grid-cols-2 animate-in fade-in slide-in-from-bottom-8 duration-700 delay-500 fill-mode-both">
        <ThreatChart data={activity.chartData} />
        <ActivityFeed activities={liveActivities} />
      </div>
    </div>
  );
}
