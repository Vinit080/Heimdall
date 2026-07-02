import { useQuery } from '@tanstack/react-query';
import api from '@/services/api';

export interface CveEntry {
  id: string;
  description: string;
  cvss: number;
  severity: string;
  published_date: string;
  software: string;
}

export interface MitreTechnique {
  id: string;
  name: string;
  active: boolean;
}

export interface MitreTactic {
  id: string;
  name: string;
  techniques: MitreTechnique[];
}

export function useCveFeed() {
  return useQuery<CveEntry[]>({
    queryKey: ['cve-feed'],
    queryFn: async () => {
      const response = await api.get('/intel/cve');
      return response.data;
    },
    staleTime: 60000,
  });
}

export function useMitreMatrix() {
  return useQuery<MitreTactic[]>({
    queryKey: ['mitre-matrix'],
    queryFn: async () => {
      const response = await api.get('/intel/mitre');
      return response.data;
    },
    staleTime: 60000,
  });
}
