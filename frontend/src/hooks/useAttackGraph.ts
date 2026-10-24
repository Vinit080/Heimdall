import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/services/api';

export interface GraphNode {
  id: string;
  label: string;
  type: 'threat_actor' | 'gateway' | 'host' | 'credential' | 'crown_jewel';
  status: 'compromised' | 'at_risk' | 'quarantined' | 'secure';
  severity: 'Critical' | 'High' | 'Medium' | 'Low';
  ip: string;
  category: string;
  os: string;
  details: string;
  last_activity: string;
}

export interface GraphLink {
  source: string;
  target: string;
  type: 'EXPLOIT' | 'PROXY_TUNNEL' | 'CREDENTIAL_THEFT' | 'LATERAL_MOVE' | 'DATA_EXFIL' | 'CONTAINED';
  protocol: string;
  label: string;
  severity: string;
}

export interface GraphMetrics {
  total_nodes: number;
  compromised_nodes: number;
  at_risk_nodes: number;
  quarantined_nodes: number;
  secure_nodes: number;
  total_edges: number;
  threat_velocity: string;
  containment_readiness: string;
}

export interface AttackGraphData {
  nodes: GraphNode[];
  links: GraphLink[];
  metrics: GraphMetrics;
}

export interface Chokepoint {
  node_id: string;
  label: string;
  type: string;
  dependent_assets_count: number;
  protects_crown_jewel: boolean;
  action: string;
}

export interface BlastRadiusResult {
  root_node_id: string;
  root_node: GraphNode;
  max_depth: number;
  blast_radius_nodes: GraphNode[];
  blast_radius_node_ids: string[];
  perimeter_levels: Record<string, string[]>;
  blast_radius_links: GraphLink[];
  metrics: {
    total_assets_impacted: number;
    crown_jewels_exposed: number;
    credentials_compromised: number;
    compound_risk_score: number;
    containment_feasibility: string;
  };
  chokepoints: Chokepoint[];
  containment_playbook: string[];
}

export function useAttackGraphTopology() {
  return useQuery<AttackGraphData>({
    queryKey: ['attackGraphTopology'],
    queryFn: async () => {
      const res = await api.get('/graph/topology');
      return res.data;
    },
    refetchInterval: 10000,
  });
}

export function useCalculateBlastRadius() {
  return useMutation<BlastRadiusResult, Error, { node_id: string; max_depth?: number }>({
    mutationFn: async (payload) => {
      const res = await api.post('/graph/blast-radius', payload);
      return res.data;
    },
  });
}

export function useContainGraphNode() {
  const queryClient = useQueryClient();
  return useMutation<{ status: string; message: string; quarantined_at: string }, Error, { node_id: string; action?: string; ip?: string }>({
    mutationFn: async (payload) => {
      const res = await api.post('/graph/contain', payload);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['attackGraphTopology'] });
    },
  });
}
