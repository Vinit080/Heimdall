import { useQuery } from '@tanstack/react-query';
import api from '@/services/api';

export interface DashboardStats {
  threatScore: number;
  todaysIncidents: number;
  incidentDelta?: string;
  maliciousIps: number;
  onlineSensors?: number;
  apiStatus: string;
  responseTime: string;
}

export interface Activity {
  id: number;
  type: string;
  source: string;
  severity: string;
  timestamp: string;
}

export interface ChartData {
  day: string;
  incidents: number;
}

export interface CountriesData {
  name: string;
  value: number;
}

export interface DashboardActivityResponse {
  activities: Activity[];
  chartData: ChartData[];
  countriesData: CountriesData[];
}

export function useDashboardStats() {
  return useQuery<DashboardStats>({
    queryKey: ['dashboardStats'],
    queryFn: async () => {
      const response = await api.get('/dashboard/stats');
      return response.data;
    },
    refetchInterval: 30000, // Refetch every 30s
  });
}

export function useDashboardActivity() {
  return useQuery<DashboardActivityResponse>({
    queryKey: ['dashboardActivity'],
    queryFn: async () => {
      const response = await api.get('/dashboard/activity');
      return response.data;
    },
    refetchInterval: 30000,
  });
}
