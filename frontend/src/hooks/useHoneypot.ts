import { useQuery, useMutation } from '@tanstack/react-query';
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

export interface HoneypotAnalysisResult {
  message: string;
  filename: string;
  size_bytes: number;
  md5: string;
  sha256: string;
  entropy: number;
  is_packed: boolean;
  indicators_found: string[];
  threat_score: number;
  is_malicious: boolean;
  threat_level: string;
  analysis_id: string;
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

export function useUploadToHoneypot() {
  return useMutation<HoneypotAnalysisResult, Error, File>({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append('file', file);
      const response = await api.post('/honeypot/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      return response.data;
    },
  });
}

export interface CanaryTokenItem {
  id: number;
  token_id: string;
  name: string;
  memo: string;
  token_type: string;
  trigger_count: number;
  last_triggered_at: string | null;
  last_attacker_ip: string | null;
  created_at: string;
}

export function useCanaryTokens() {
  return useQuery<CanaryTokenItem[]>({
    queryKey: ['canary-tokens'],
    queryFn: async () => {
      const response = await api.get('/canary/tokens');
      return response.data;
    },
    refetchInterval: 5000,
  });
}

export function useGenerateCanary() {
  return useMutation({
    mutationFn: async (payload: { name: string; memo?: string; token_type?: string }) => {
      const response = await api.post('/canary/generate', payload);
      return response.data;
    },
  });
}

export function useDeleteCanary() {
  return useMutation({
    mutationFn: async (tokenId: string) => {
      const response = await api.delete(`/canary/tokens/${tokenId}`);
      return response.data;
    },
  });
}

