import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { CountriesData } from '@/hooks/useDashboard';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts';

interface CountriesChartProps {
  data: CountriesData[];
}

const COLORS = ['#06b6d4', '#ef4444', '#f59e0b', '#8b5cf6', '#10b981'];

export function CountriesChart({ data }: CountriesChartProps) {
  return (
    <Card className="glass-panel border-0 col-span-1 md:col-span-2 lg:col-span-2">
      <CardHeader>
        <CardTitle className="text-lg">Target Sources</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-[300px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="45%"
                innerRadius={60}
                outerRadius={90}
                paddingAngle={5}
                dataKey="value"
                stroke="none"
              >
                {data.map((_, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip 
                contentStyle={{ backgroundColor: 'rgba(0,0,0,0.8)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px' }}
                itemStyle={{ color: '#fff' }}
              />
              <Legend verticalAlign="bottom" height={36} iconType="circle" />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
