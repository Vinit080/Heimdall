import { useQuery } from '@tanstack/react-query';
import api from '@/services/api';

export interface HoneypotEvent {
  id: string;
  source_ip: string;
  country: string;
  target_port: number;
  protocol: string;
  timestamp: string;
}

export interface PortStat {
  port: string;
  attacks: number;
}

export interface CountryStat {
  country: string;
  attacks: number;
}

export interface HoneypotStats {
  top_ports: PortStat[];
  top_countries: CountryStat[];
}

export function useHoneypotEvents() {
  return useQuery<HoneypotEvent[]>({
    queryKey: ['honeypot-events'],
    queryFn: async () => {
      const response = await api.get('/honeypot/events');
      return response.data;
    },
    refetchInterval: 5000, // Refetch every 5 seconds for a "live" feel
  });
}

export function useHoneypotStats() {
  return useQuery<HoneypotStats>({
    queryKey: ['honeypot-stats'],
    queryFn: async () => {
      const response = await api.get('/honeypot/stats');
      return response.data;
    },
    staleTime: 60000,
  });
}
