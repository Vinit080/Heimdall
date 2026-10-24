import type { ChartData } from '@/hooks/useDashboard';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { TrendingUp } from 'lucide-react';

interface ThreatChartProps {
  data: ChartData[];
}

export function ThreatChart({ data }: ThreatChartProps) {
  return (
    <div className="glass-panel tactical-corner p-5 col-span-1 md:col-span-2 lg:col-span-4 flex flex-col">
      <div className="flex items-center justify-between pb-3 border-b border-border/60 mb-4">
        <div className="flex items-center gap-2">
          <TrendingUp className="h-4 w-4 text-primary" />
          <h3 className="font-code text-xs font-bold uppercase tracking-wider text-foreground">
            INCIDENT VELOCITY // 7-DAY TIMELINE
          </h3>
        </div>
        <div className="text-[10px] font-mono text-muted-foreground uppercase tracking-wider">
          AGGREGATED TELEMETRY
        </div>
      </div>

      <div className="h-[280px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="colorIncidents" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#e11d48" stopOpacity={0.25} />
                <stop offset="95%" stopColor="#e11d48" stopOpacity={0.0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.2)" vertical={false} />
            <XAxis 
              dataKey="day" 
              stroke="rgba(100, 116, 139, 0.8)" 
              fontSize={11} 
              tickLine={false} 
              axisLine={false}
              fontFamily="JetBrains Mono, monospace" 
            />
            <YAxis 
              stroke="rgba(100, 116, 139, 0.8)" 
              fontSize={11} 
              tickLine={false} 
              axisLine={false} 
              fontFamily="JetBrains Mono, monospace"
            />
            <Tooltip 
              contentStyle={{ 
                backgroundColor: 'var(--card)', 
                borderColor: 'var(--border)', 
                borderRadius: '6px',
                fontFamily: 'JetBrains Mono, monospace',
                fontSize: '12px',
                boxShadow: '0 4px 20px rgba(0,0,0,0.15)'
              }}
              labelStyle={{ color: 'var(--foreground)', fontWeight: 600 }}
              itemStyle={{ color: '#e11d48' }}
            />
            <Area 
              type="monotone" 
              dataKey="incidents" 
              stroke="#e11d48" 
              strokeWidth={2}
              fillOpacity={1} 
              fill="url(#colorIncidents)" 
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
