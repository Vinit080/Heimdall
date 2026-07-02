import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/services/api';

export interface ThreatIoC {
  id: number;
  indicator: string;
  type: string;
  source: string;
  confidence: number;
  severity: string;
  status: string;
  created_at: string;
}

export function useThreats(type?: string, status?: string) {
  return useQuery<ThreatIoC[]>({
    queryKey: ['threats', type, status],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (type) params.append('type', type);
      if (status) params.append('status', status);
      
      const response = await api.get(`/threats?${params.toString()}`);
      return response.data;
    },
    refetchInterval: 15000, // Poll every 15s to simulate real-time
  });
}

export function useCreateThreat() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: Partial<ThreatIoC>) => {
      const response = await api.post('/threats', data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['threats'] });
    },
  });
}

export function useUpdateThreat() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, data }: { id: number; data: Partial<ThreatIoC> }) => {
      const response = await api.put(`/threats/${id}`, data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['threats'] });
    },
  });
}

export function useSimulateAggregation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (count: number = 20) => {
      const response = await api.post(`/threats/generate?count=${count}`);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['threats'] });
    },
  });
}
