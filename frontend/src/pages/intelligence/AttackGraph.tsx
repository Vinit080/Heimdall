import React, { useState, useMemo, useCallback, useEffect } from 'react';
import {
  ReactFlow,
  Controls,
  Background,
  useNodesState,
  useEdgesState,
  MarkerType,
  Handle,
  Position,
} from '@xyflow/react';
import type { Node, Edge, NodeProps } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import {
  useAttackGraphTopology,
  useCalculateBlastRadius,
  useContainGraphNode,
} from '@/hooks/useAttackGraph';
import type {
  GraphNode,
  BlastRadiusResult,
} from '@/hooks/useAttackGraph';
import { Button } from '@/components/ui/button';
import {
  ShieldAlert,
  Server,
  Lock,
  Key,
  Flame,
  Radio,
  Crosshair,
  RotateCcw,
  Zap,
  Network,
} from 'lucide-react';

// Custom Node Renderer for Tactical Security Entities
const TacticalNode = ({ data, selected }: NodeProps) => {
  const node = data.node as GraphNode;
  const isBlastRadius = Boolean(data.isBlastRadius);
  const isBlastRoot = Boolean(data.isBlastRoot);
  const isDimmed = Boolean(data.isDimmed);

  const getIcon = () => {
    switch (node.type) {
      case 'threat_actor':
        return <SkullIcon className="w-4 h-4 text-red-500" />;
      case 'gateway':
        return <Network className="w-4 h-4 text-sky-500" />;
      case 'credential':
        return <Key className="w-4 h-4 text-amber-500" />;
      case 'crown_jewel':
        return <Flame className="w-4 h-4 text-amber-500" />;
      default:
        return <Server className="w-4 h-4 text-primary" />;
    }
  };

  const getStatusBorder = () => {
    if (isBlastRoot) return 'border-red-500 ring-2 ring-red-500/50';
    if (isBlastRadius) return 'border-amber-500 ring-2 ring-amber-500/40';
    if (node.status === 'quarantined') return 'border-emerald-500/80';
    if (node.status === 'compromised') return 'border-red-500/70';
    if (node.status === 'at_risk') return 'border-amber-500/70';
    return 'border-border/80';
  };

  return (
    <div
      className={`relative px-3.5 py-2.5 rounded-none border transition-all duration-300 w-56 text-left cursor-pointer ${
        selected ? 'shadow-lg border-primary' : ''
      } ${getStatusBorder()} ${
        isDimmed ? 'opacity-35 grayscale' : 'opacity-100'
      } bg-card/95 backdrop-blur-md`}
    >
      <Handle type="target" position={Position.Top} className="!bg-primary !w-2 !h-2" />
      <Handle type="source" position={Position.Bottom} className="!bg-primary !w-2 !h-2" />

      {/* Header Tag */}
      <div className="flex items-center justify-between gap-1 mb-1.5">
        <div className="flex items-center gap-1.5 min-w-0">
          {getIcon()}
          <span className="font-code text-[9px] uppercase tracking-widest font-bold truncate text-muted-foreground">
            {node.category || node.type}
          </span>
        </div>
        <span
          className={`font-code text-[8px] uppercase tracking-wider font-bold px-1.5 py-0.2 rounded border ${
            node.status === 'compromised'
              ? 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/30'
              : node.status === 'quarantined'
              ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
              : node.status === 'at_risk'
              ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30'
              : 'bg-slate-500/10 text-slate-600 dark:text-slate-400 border-slate-500/30'
          }`}
        >
          {node.status}
        </span>
      </div>

      {/* Node Title */}
      <div className="font-heading font-bold text-xs text-foreground truncate" title={node.label}>
        {node.label}
      </div>

      {/* IP & OS Footer */}
      <div className="flex items-center justify-between text-[10px] font-mono text-muted-foreground mt-1.5 pt-1.5 border-t border-border/40">
        <span className="truncate">{node.ip}</span>
        {node.severity === 'Critical' && (
          <span className="text-red-600 dark:text-red-400 font-bold uppercase text-[9px]">CRIT</span>
        )}
      </div>

      {/* Blast indicator tag */}
      {isBlastRoot && (
        <span className="absolute -top-2.5 -right-2 bg-red-600 text-white font-code text-[8px] font-extrabold px-1.5 py-0.5 rounded shadow">
          ORIGIN
        </span>
      )}
      {isBlastRadius && !isBlastRoot && (
        <span className="absolute -top-2.5 -right-2 bg-amber-500 text-black font-code text-[8px] font-extrabold px-1.5 py-0.5 rounded shadow">
          PERIMETER
        </span>
      )}
    </div>
  );
};

function SkullIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <circle cx="9" cy="12" r="1" />
      <circle cx="15" cy="12" r="1" />
      <path d="M8 20v2h8v-2" />
      <path d="m12.5 17-.5-1-.5 1h1z" />
      <path d="M16 20a2 2 0 0 0 1.56-3.25 8 8 0 1 0-11.12 0A2 2 0 0 0 8 20" />
    </svg>
  );
}

const nodeTypes = {
  tacticalNode: TacticalNode,
};

export default function AttackGraph() {
  const { data: graphData, isLoading, refetch } = useAttackGraphTopology();
  const blastMutation = useCalculateBlastRadius();
  const containMutation = useContainGraphNode();

  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [blastResult, setBlastResult] = useState<BlastRadiusResult | null>(null);
  const [filterType, setFilterType] = useState<string>('all');
  const [blastDepth, setBlastDepth] = useState<number>(2);

  // Position layout coordinates for standard nodes
  const initialPositions: Record<string, { x: number; y: number }> = useMemo(() => ({
    'node-ext-01': { x: 50, y: 180 },
    'node-gw-01': { x: 300, y: 180 },
    'node-host-01': { x: 580, y: 180 },
    'node-cred-01': { x: 580, y: 30 },
    'node-host-02': { x: 860, y: 180 },
    'node-cred-02': { x: 860, y: 30 },
    'node-host-03': { x: 1140, y: 180 },
    'node-target-01': { x: 860, y: 330 },
    'node-target-02': { x: 1140, y: 330 },
  }), []);

  // Compute ReactFlow Nodes
  const flowNodes: Node[] = useMemo(() => {
    if (!graphData?.nodes) return [];

    const blastNodeSet = new Set(blastResult?.blast_radius_node_ids || []);
    const isBlastActive = blastResult !== null;

    return graphData.nodes
      .filter((n) => filterType === 'all' || n.type === filterType)
      .map((n, index) => {
        const defaultPos = initialPositions[n.id] || {
          x: 200 + (index % 4) * 260,
          y: 400 + Math.floor(index / 4) * 140,
        };

        const isBlastRadius = blastNodeSet.has(n.id);
        const isBlastRoot = blastResult?.root_node_id === n.id;
        const isDimmed = isBlastActive && !isBlastRadius;

        return {
          id: n.id,
          type: 'tacticalNode',
          position: defaultPos,
          data: {
            node: n,
            isBlastRadius,
            isBlastRoot,
            isDimmed,
          },
        };
      });
  }, [graphData, blastResult, filterType, initialPositions]);

  // Compute ReactFlow Edges
  const flowEdges: Edge[] = useMemo(() => {
    if (!graphData?.links) return [];

    const blastLinks = blastResult?.blast_radius_links || [];
    const blastLinkKeys = new Set(blastLinks.map((l) => `${l.source}->${l.target}`));

    return graphData.links.map((link, idx) => {
      const isBlastEdge = blastLinkKeys.has(`${link.source}->${link.target}`);

      return {
        id: `e-${link.source}-${link.target}-${idx}`,
        source: link.source,
        target: link.target,
        animated: isBlastEdge || link.type === 'EXPLOIT',
        label: `${link.label} (${link.protocol})`,
        labelStyle: {
          fontSize: 9,
          fontFamily: 'JetBrains Mono, monospace',
          fill: isBlastEdge ? '#f59e0b' : 'var(--muted-foreground)',
        },
        labelBgStyle: {
          fill: 'var(--card)',
          stroke: isBlastEdge ? '#f59e0b' : 'var(--border)',
          strokeWidth: 0.5,
        },
        style: {
          stroke: isBlastEdge
            ? '#f59e0b'
            : link.severity === 'Critical'
            ? '#ef4444'
            : link.severity === 'High'
            ? '#f59e0b'
            : 'var(--border)',
          strokeWidth: isBlastEdge ? 2.5 : 1.5,
        },
        markerEnd: {
          type: MarkerType.ArrowClosed,
          width: 14,
          height: 14,
          color: isBlastEdge ? '#f59e0b' : 'var(--border)',
        },
      };
    });
  }, [graphData, blastResult]);

  const [nodes, setNodes, onNodesChange] = useNodesState(flowNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(flowEdges);

  useEffect(() => {
    setNodes((prevNodes) => {
      if (!prevNodes || prevNodes.length === 0) return flowNodes;
      const posMap = new Map(prevNodes.map((n) => [n.id, n.position]));
      return flowNodes.map((fn) => ({
        ...fn,
        position: posMap.get(fn.id) || fn.position,
      }));
    });
  }, [flowNodes, setNodes]);

  useEffect(() => {
    setEdges(flowEdges);
  }, [flowEdges, setEdges]);

  // Click on a node in graph
  const onNodeClick = useCallback((_: React.MouseEvent, node: Node) => {
    setSelectedNodeId(node.id);
  }, []);

  const selectedNode = useMemo(() => {
    if (!selectedNodeId || !graphData?.nodes) return null;
    return graphData.nodes.find((n) => n.id === selectedNodeId) || null;
  }, [selectedNodeId, graphData]);

  // Handle Blast Radius trigger
  const handleSimulateBlast = () => {
    if (!selectedNodeId) return;
    blastMutation.mutate(
      { node_id: selectedNodeId, max_depth: blastDepth },
      {
        onSuccess: (res) => {
          setBlastResult(res);
        },
        onError: (err: any) => {
          alert(err?.response?.data?.error || err.message || 'Blast radius calculation failed');
        },
      }
    );
  };

  // Clear blast radius simulation
  const handleClearBlast = () => {
    setBlastResult(null);
  };

  // Handle Node Containment
  const handleContainNode = (node: GraphNode) => {
    if (confirm(`Execute immediate air-gap quarantine on node '${node.label}'?`)) {
      containMutation.mutate(
        { node_id: node.id, action: 'quarantine_host', ip: node.ip },
        {
          onSuccess: (data) => {
            alert(data.message);
            refetch();
          },
        }
      );
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto animate-in fade-in duration-300">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 border-b border-border/60 pb-5">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[10px] font-code font-bold uppercase tracking-widest text-primary px-1.5 py-0.5 bg-primary/10 border border-primary/20 rounded">
              SECTOR 08 // TOPOLOGY
            </span>
            <span className="text-[11px] font-code text-muted-foreground uppercase tracking-widest">
              ATTACK GRAPH & BLAST RADIUS FORENSICS
            </span>
          </div>
          <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight font-heading text-foreground uppercase">
            Adversary Lateral Graph
          </h2>
          <p className="text-muted-foreground text-xs font-mono mt-1">
            Dynamic attack path correlation, asset blast-radius simulation, and automated graph-level containment.
          </p>
        </div>

        {/* Telemetry Metrics */}
        <div className="flex items-center gap-3">
          <div className="tactical-corner glass-panel px-3.5 py-2 flex items-center gap-3 border-border/80">
            <div>
              <div className="text-[9px] font-code uppercase tracking-widest text-muted-foreground">Network Nodes</div>
              <div className="text-base font-bold font-code text-foreground">{graphData?.metrics.total_nodes || 0}</div>
            </div>
            <Server className="w-4 h-4 text-muted-foreground/60" />
          </div>

          <div className="tactical-corner glass-panel px-3.5 py-2 flex items-center gap-3 border-red-500/30">
            <div>
              <div className="text-[9px] font-code uppercase tracking-widest text-red-500/80">Compromised</div>
              <div className="text-base font-bold font-code text-red-600 dark:text-red-400">
                {graphData?.metrics.compromised_nodes || 0}
              </div>
            </div>
            <ShieldAlert className="w-4 h-4 text-red-500/80" />
          </div>

          <div className="tactical-corner glass-panel px-3.5 py-2 flex items-center gap-3 border-amber-500/30">
            <div>
              <div className="text-[9px] font-code uppercase tracking-widest text-amber-500/80">Perimeter At Risk</div>
              <div className="text-base font-bold font-code text-amber-600 dark:text-amber-400">
                {graphData?.metrics.at_risk_nodes || 0}
              </div>
            </div>
            <Radio className="w-4 h-4 text-amber-500/80" />
          </div>
        </div>
      </div>

      {/* Control Strip & Filters */}
      <div className="tactical-corner glass-panel p-3 border border-border/80 flex flex-wrap items-center justify-between gap-3 text-xs font-code">
        <div className="flex items-center gap-2">
          <span className="text-muted-foreground uppercase tracking-widest text-[10px]">Filter View:</span>
          {(['all', 'host', 'crown_jewel', 'credential', 'threat_actor'] as const).map((type) => (
            <button
              key={type}
              onClick={() => setFilterType(type)}
              className={`px-2.5 py-1 uppercase text-[10px] tracking-wider border transition-all ${
                filterType === type
                  ? 'bg-primary/10 border-primary text-primary font-bold'
                  : 'bg-secondary/20 dark:bg-secondary/10 border-border/50 text-muted-foreground hover:text-foreground'
              }`}
            >
              {type === 'all' ? 'All Entities' : type.replace('_', ' ')}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
            <span>Radius Depth:</span>
            <select
              value={blastDepth}
              onChange={(e) => setBlastDepth(Number(e.target.value))}
              className="bg-secondary/30 dark:bg-secondary/15 border border-border/80 px-2 py-0.5 rounded text-foreground font-mono focus:outline-none"
            >
              <option value={1} className="bg-background">1 Hop (Direct)</option>
              <option value={2} className="bg-background">2 Hops (Lateral)</option>
              <option value={3} className="bg-background">3 Hops (Perimeter)</option>
            </select>
          </div>

          {blastResult && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleClearBlast}
              className="h-7 px-2.5 text-[10px] font-code uppercase tracking-wider border-border/80"
            >
              <RotateCcw className="w-3 h-3 mr-1" /> Reset Simulation
            </Button>
          )}
        </div>
      </div>

      {/* Canvas Workspace & Inspector Split */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Main Graph Canvas */}
        <div className="lg:col-span-3 tactical-corner glass-panel border border-border/80 h-[640px] relative overflow-hidden flex flex-col p-0 shadow-lg">
          {isLoading ? (
            <div className="flex-1 flex items-center justify-center font-code text-xs text-muted-foreground">
              COMPUTING ATTACK GRAPH TOPOLOGY...
            </div>
          ) : (
            <ReactFlow
              nodes={nodes}
              edges={edges}
              onNodesChange={onNodesChange}
              onEdgesChange={onEdgesChange}
              onNodeClick={onNodeClick}
              nodeTypes={nodeTypes}
              fitView
              className="bg-secondary/10"
            >
              <Background color="var(--border)" gap={24} size={1} />
              <Controls className="!bg-card !border-border !text-foreground !fill-foreground" />
            </ReactFlow>
          )}

          {/* Legend Strip */}
          <div className="absolute bottom-3 left-3 bg-card/90 backdrop-blur-md border border-border/70 p-2 flex items-center gap-3 text-[10px] font-code uppercase tracking-widest text-muted-foreground">
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-red-500" /> Compromised
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-amber-500" /> Lateral Risk
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-500" /> Contained
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-sky-500" /> Mission Asset
            </span>
          </div>
        </div>

        {/* Node & Blast Radius Forensics Drawer */}
        <div className="tactical-corner glass-panel border border-border/80 h-[640px] flex flex-col p-0 overflow-hidden">
          <div className="p-3.5 border-b border-border/60 bg-secondary/30 dark:bg-secondary/15 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Crosshair className="w-4 h-4 text-primary" />
              <h3 className="text-xs font-code uppercase tracking-widest font-bold text-foreground">
                Node Forensics
              </h3>
            </div>
            {selectedNode && (
              <span className="text-[10px] font-code text-muted-foreground">
                {selectedNode.type}
              </span>
            )}
          </div>

          <div className="p-4 flex-1 overflow-y-auto space-y-5 scrollbar-thin">
            {selectedNode ? (
              <>
                {/* Node Metadata Card */}
                <div className="space-y-3">
                  <div>
                    <span className="text-[9px] font-code uppercase tracking-widest text-muted-foreground">
                      Target Entity
                    </span>
                    <h4 className="font-heading font-extrabold text-sm text-foreground uppercase mt-0.5">
                      {selectedNode.label}
                    </h4>
                  </div>

                  <div className="grid grid-cols-2 gap-2 font-mono text-xs">
                    <div className="p-2 bg-secondary/20 dark:bg-secondary/10 border border-border/40">
                      <div className="text-[9px] uppercase tracking-widest text-muted-foreground font-code">IP Address</div>
                      <div className="font-semibold text-foreground truncate">{selectedNode.ip}</div>
                    </div>
                    <div className="p-2 bg-secondary/20 dark:bg-secondary/10 border border-border/40">
                      <div className="text-[9px] uppercase tracking-widest text-muted-foreground font-code">System Role</div>
                      <div className="font-semibold text-foreground truncate">{selectedNode.category}</div>
                    </div>
                    <div className="p-2 bg-secondary/20 dark:bg-secondary/10 border border-border/40 col-span-2">
                      <div className="text-[9px] uppercase tracking-widest text-muted-foreground font-code">OS / Firmware</div>
                      <div className="font-semibold text-foreground truncate">{selectedNode.os}</div>
                    </div>
                  </div>

                  <div className="p-2.5 bg-secondary/20 dark:bg-secondary/10 border border-border/40 text-xs font-mono text-muted-foreground leading-relaxed">
                    <span className="text-foreground font-semibold">Evidence: </span>
                    {selectedNode.details}
                  </div>
                </div>

                {/* Blast Radius Action Triggers */}
                <div className="border-t border-border/40 pt-4 space-y-2">
                  <Button
                    onClick={handleSimulateBlast}
                    disabled={blastMutation.isPending}
                    className="w-full cyber-button h-8 text-xs font-code uppercase tracking-wider flex items-center justify-center gap-1.5"
                  >
                    <Zap className="w-3.5 h-3.5" />
                    {blastMutation.isPending ? 'Simulating...' : 'Calculate Blast Radius'}
                  </Button>

                  <Button
                    variant="outline"
                    onClick={() => handleContainNode(selectedNode)}
                    disabled={containMutation.isPending || selectedNode.status === 'quarantined'}
                    className="w-full h-8 text-xs font-code uppercase tracking-wider border-red-500/40 text-red-600 dark:text-red-400 hover:bg-red-500/10 flex items-center justify-center gap-1.5"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    {selectedNode.status === 'quarantined' ? 'Host Quarantined' : 'Execute Rapid Containment'}
                  </Button>
                </div>

                {/* Blast Radius Results Panel */}
                {blastResult && blastResult.root_node_id === selectedNode.id && (
                  <div className="border-t border-border/40 pt-4 space-y-4 animate-in fade-in duration-300">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-code uppercase tracking-widest text-amber-500 font-bold flex items-center gap-1">
                        <Flame className="w-3 h-3" /> Perimeter Blast Analysis
                      </span>
                      <span className="font-code text-xs font-bold text-amber-500">
                        RISK {blastResult.metrics.compound_risk_score}/100
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                      <div className="p-2 bg-amber-500/10 border border-amber-500/20 text-center">
                        <div className="text-[9px] uppercase font-code text-amber-600 dark:text-amber-400">Crown Jewels</div>
                        <div className="text-lg font-bold text-foreground">{blastResult.metrics.crown_jewels_exposed}</div>
                      </div>
                      <div className="p-2 bg-amber-500/10 border border-amber-500/20 text-center">
                        <div className="text-[9px] uppercase font-code text-amber-600 dark:text-amber-400">Total Reachable</div>
                        <div className="text-lg font-bold text-foreground">{blastResult.metrics.total_assets_impacted}</div>
                      </div>
                    </div>

                    {/* Bottleneck Chokepoints */}
                    {blastResult.chokepoints.length > 0 && (
                      <div className="space-y-1.5">
                        <span className="text-[9px] font-code uppercase tracking-widest text-muted-foreground font-bold">
                          Critical Chokepoint
                        </span>
                        {blastResult.chokepoints.map((cp) => (
                          <div key={cp.node_id} className="p-2 bg-secondary/30 border border-border/60 text-[11px] font-mono">
                            <div className="font-bold text-foreground">{cp.label}</div>
                            <div className="text-[10px] text-muted-foreground mt-0.5">{cp.action}</div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Containment Playbook */}
                    <div className="space-y-1.5">
                      <span className="text-[9px] font-code uppercase tracking-widest text-muted-foreground font-bold">
                        Automated Playbook Actions
                      </span>
                      <ol className="list-decimal list-inside text-[10px] font-mono text-muted-foreground space-y-1">
                        {blastResult.containment_playbook.map((step, idx) => (
                          <li key={idx} className="leading-tight text-foreground/80">
                            {step}
                          </li>
                        ))}
                      </ol>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center text-muted-foreground p-4">
                <Crosshair className="w-10 h-10 mb-3 opacity-20 text-primary" />
                <p className="font-code text-xs uppercase tracking-wider">
                  Select a node from the topology to inspect forensic telemetry and calculate blast exposure.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
