import type { CountriesData } from '@/hooks/useDashboard';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { Globe } from 'lucide-react';

interface CountriesChartProps {
  data: CountriesData[];
}

// Sophisticated aerospace/tactical palette (no neon, visible in both light & dark modes)
const COLORS = [
  '#e11d48', // Ruby
  '#2563eb', // Aerospace Cobalt
  '#d97706', // Amber
  '#6366f1', // Indigo
  '#0d9488', // Deep Teal
  '#64748b'  // Slate Steel
];

export function CountriesChart({ data }: CountriesChartProps) {
  return (
    <div className="glass-panel tactical-corner p-5 col-span-1 md:col-span-2 lg:col-span-2 flex flex-col">
      <div className="flex items-center justify-between pb-3 border-b border-border/60 mb-4">
        <div className="flex items-center gap-2">
          <Globe className="h-4 w-4 text-primary" />
          <h3 className="font-code text-xs font-bold uppercase tracking-wider text-foreground">
            TARGETED GEOGRAPHIES // ORIGINS
          </h3>
        </div>
        <div className="text-[10px] font-mono text-muted-foreground uppercase tracking-wider">
          DISTRIBUTION
        </div>
      </div>

      <div className="h-[280px] w-full flex items-center justify-center">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="45%"
              innerRadius={55}
              outerRadius={85}
              paddingAngle={4}
              dataKey="value"
              stroke="transparent"
            >
              {data.map((_, index) => (
                <Cell 
                  key={`cell-${index}`} 
                  fill={COLORS[index % COLORS.length]} 
                  className="transition-all hover:opacity-85"
                />
              ))}
            </Pie>
            <Tooltip 
              contentStyle={{ 
                backgroundColor: 'var(--card)', 
                borderColor: 'var(--border)', 
                borderRadius: '6px',
                fontFamily: 'JetBrains Mono, monospace',
                fontSize: '12px',
                boxShadow: '0 4px 20px rgba(0,0,0,0.15)'
              }}
              itemStyle={{ color: 'var(--foreground)' }}
            />
            <Legend 
              verticalAlign="bottom" 
              height={36} 
              iconType="circle" 
              wrapperStyle={{ 
                fontFamily: 'JetBrains Mono, monospace', 
                fontSize: '11px',
                color: 'var(--muted-foreground)'
              }}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
