import { useQuery } from '@tanstack/react-query';
import api from '@/services/api';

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
