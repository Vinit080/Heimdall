import { useEffect } from 'react';
import {
  ReactFlow,
  Controls,
  Background,
  useNodesState,
  useEdgesState,
  MarkerType
} from '@xyflow/react';
import type { Node, Edge } from '@xyflow/react';
import '@xyflow/react/dist/style.css';

// Custom Nodes can be styled, for now we will use default nodes but styled through properties
const initialNodes: Node[] = [
  {
    id: 'attacker',
    type: 'input',
    data: { label: 'Attacker IP: 192.168.1.100' },
    position: { x: 50, y: 150 },
    style: { background: '#1f2937', color: '#ef4444', border: '1px solid #ef4444', borderRadius: '8px', padding: '10px' },
  },
];

const initialEdges: Edge[] = [];

export default function KillChainGraph() {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);
  
  // Remove the static step-based interval, implement real socket listener
  useEffect(() => {
    // We import socket.io inside useEffect to ensure it only runs on client
    import('socket.io-client').then((io) => {
      // Connect to the Flask backend using configured socket/api url
      const socketUrl = import.meta.env.VITE_SOCKET_URL || (import.meta.env.VITE_API_BASE_URL ? new URL(import.meta.env.VITE_API_BASE_URL).origin : window.location.origin);
      const socket = io.default(socketUrl, { path: '/socket.io/' });
      
      socket.on('new_threat', (data: any) => {
        console.log("Real threat received via WebSockets:", data);
        
        // Dynamically add the attacker node to the graph
        const newAttackerId = `attacker-${Date.now()}`;
        
        setNodes((nds) => [
          ...nds,
          {
            id: newAttackerId,
            type: 'input',
            data: { label: `Attacker IP: ${data.ip}` },
            position: { x: Math.random() * 200, y: Math.random() * 300 },
            style: { background: '#1f2937', color: '#ef4444', border: '1px solid #ef4444', borderRadius: '8px', padding: '10px' },
          },
          {
            id: `honeypot-${newAttackerId}`,
            type: 'default',
            data: { label: `Honeypot (Port ${data.port})` },
            position: { x: 300, y: Math.random() * 300 },
            style: { background: '#1f2937', color: '#3b82f6', border: '1px solid #3b82f6', borderRadius: '8px', padding: '10px' },
          }
        ]);
        
        setEdges((eds) => [
          ...eds,
          {
            id: `e-${newAttackerId}-honeypot`,
            source: newAttackerId,
            target: `honeypot-${newAttackerId}`,
            animated: true,
            style: { stroke: '#ef4444', strokeWidth: 2 },
            markerEnd: { type: MarkerType.ArrowClosed, color: '#ef4444' },
            label: 'TCP SYN (Tarpitted)',
            labelStyle: { fill: '#9ca3af', fontSize: 12 },
            labelBgStyle: { fill: '#111827' }
          }
        ]);
      });

      return () => {
        socket.disconnect();
      };
    });
  }, [setNodes, setEdges]);

  return (
    <div style={{ height: '400px', width: '100%' }} className="glass-panel border border-border/50 rounded-md">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        fitView
        attributionPosition="bottom-right"
        className="bg-black/20"
      >
        <Background color="#333" gap={16} />
        <Controls className="bg-background border-border text-foreground fill-foreground" />
      </ReactFlow>
    </div>
  );
}
