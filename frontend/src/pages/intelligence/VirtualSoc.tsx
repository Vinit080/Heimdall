import React, { useEffect, useState, useRef, useMemo, useCallback } from 'react';
import {
  Bot, Database, Activity, ShieldAlert, Terminal, Send, Server, Users,
  Coffee, Volume2, VolumeX, AlertTriangle, Radio, Play,
  Lock, Mail, Shield, Eye, Pause, Footprints, ChevronLeft, ChevronRight,
  Key, Monitor, RefreshCw, Layers
} from 'lucide-react';
import { io, Socket } from 'socket.io-client';
import api from '../../services/api';

type AgentState = 'IDLE' | 'WORKING' | 'DONE';
type DefconLevel = 5 | 4 | 3 | 2 | 1;
type HumanActivity = 'typing' | 'walking' | 'drinking' | 'chatting' | 'inspecting' | 'idle';

export interface SocArtifact {
  id: string;
  type: string;
  indicator: string;
  title: string;
  source: string;
  severity: string;
  confidence: number;
  status: string;
  created_at: string | null;
}

interface AgentDossier {
  id: string;
  name: string;
  gender: 'male' | 'female';
  role: string;
  title: string;
  specialty: string;
  color: string;
  accentHex: string;
  jacketColor: string;
  hairColor: string;
  hairStyle: 'short' | 'ponytail' | 'bun' | 'curly' | 'director';
  deskPos: { x: number; y: number };
}

// Built-in Web Audio API sound synthesizer
const playSoundEffect = (type: 'blip' | 'alert' | 'coffee' | 'success' | 'click' | 'step', enabled: boolean) => {
  if (!enabled) return;
  try {
    const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();

    if (type === 'click') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(800, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(400, ctx.currentTime + 0.05);
      gain.gain.setValueAtTime(0.04, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.05);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.05);
    } else if (type === 'blip') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(659.25, ctx.currentTime); // E5
      gain.gain.setValueAtTime(0.05, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.12);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.12);
    } else if (type === 'alert') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(520, ctx.currentTime);
      osc.frequency.linearRampToValueAtTime(980, ctx.currentTime + 0.25);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.35);
    } else if (type === 'coffee') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(440, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.25);
      gain.gain.setValueAtTime(0.05, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.3);
    } else if (type === 'success') {
      [523.25, 659.25, 783.99, 1046.50].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.06);
        gain.gain.setValueAtTime(0.04, ctx.currentTime + idx * 0.06);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.06 + 0.18);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + idx * 0.06);
        osc.stop(ctx.currentTime + idx * 0.06 + 0.18);
      });
    }
  } catch {
    // Audio context may be restricted
  }
};

// Full-Body Animated Human Figure with Modern Outfits
const FullBodyHumanFigure: React.FC<{
  dossier: AgentDossier;
  state: AgentState;
  activity: HumanActivity;
  isMoving: boolean;
  facing: 'left' | 'right';
  hasCoffee: boolean;
}> = ({ dossier, state, activity, isMoving, facing, hasCoffee }) => {
  const isWorking = state === 'WORKING';
  const isDone = state === 'DONE';

  return (
    <div
      className={`relative select-none transition-transform duration-200 flex flex-col items-center ${
        facing === 'left' ? '-scale-x-100' : 'scale-x-100'
      }`}
      style={{ width: '48px', height: '82px' }}
    >
      {/* State Aura Floor Shadow */}
      <div
        className={`absolute bottom-0 w-8 h-2.5 rounded-full blur-xs transition-all ${
          isWorking
            ? 'bg-cyan-400/80 animate-ping'
            : isDone
            ? 'bg-emerald-400/80'
            : 'bg-black/60'
        }`}
      />

      {/* Coffee Mug in Hand */}
      {hasCoffee && (
        <div className="absolute right-0 top-7 z-30 flex items-center gap-0.5">
          <div className="bg-amber-900 border border-amber-500 rounded-sm px-1 py-0.5 text-[7px] text-amber-200 shadow flex items-center">
            <Coffee className="w-2 h-2 text-amber-300" />
            <span className="text-[6px] font-mono">☕</span>
          </div>
        </div>
      )}

      {/* Full Body SVG Figure */}
      <svg
        width="48"
        height="80"
        viewBox="0 0 50 90"
        className={`drop-shadow-lg ${isMoving ? 'animate-[walk_0.5s_infinite_alternate]' : isWorking ? 'animate-pulse' : ''}`}
      >
        <defs>
          <linearGradient id={`jacket-${dossier.id}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#1e293b" />
            <stop offset="60%" stopColor={dossier.jacketColor} />
            <stop offset="100%" stopColor="#0f172a" />
          </linearGradient>
        </defs>

        {/* HEAD */}
        <circle cx="25" cy="18" r="9.5" fill="#fcd5ce" stroke="#e2e8f0" strokeWidth="0.8" />

        {/* HAIR STYLES */}
        {dossier.hairStyle === 'ponytail' && (
          <g>
            <path d="M 16 17 C 16 7, 34 7, 34 17 C 32 10, 18 10, 16 17 Z" fill={dossier.hairColor} />
            <path d="M 16 15 C 10 20, 12 30, 8 32 C 12 28, 14 20, 18 17 Z" fill={dossier.hairColor} />
          </g>
        )}
        {dossier.hairStyle === 'bun' && (
          <g>
            <path d="M 16 17 C 16 7, 34 7, 34 17 C 32 10, 18 10, 16 17 Z" fill={dossier.hairColor} />
            <circle cx="25" cy="7" r="4.5" fill={dossier.hairColor} />
          </g>
        )}
        {dossier.hairStyle === 'curly' && (
          <path d="M 15 18 C 13 8, 37 8, 35 18 C 37 13, 13 13, 15 18 Z" fill={dossier.hairColor} stroke={dossier.hairColor} strokeWidth="2" strokeDasharray="2,2" />
        )}
        {dossier.hairStyle === 'director' && (
          <path d="M 16 17 C 16 8, 34 8, 34 17 C 32 11, 18 11, 16 17 Z" fill="#94a3b8" />
        )}
        {dossier.hairStyle === 'short' && (
          <path d="M 16 17 C 16 8, 34 8, 34 17 C 32 11, 18 11, 16 17 Z" fill={dossier.hairColor} />
        )}

        {/* SMART VISOR / GLASSES */}
        <rect
          x="19"
          y="15"
          width="13"
          height="4.5"
          rx="1.5"
          fill="#020617"
          stroke={isWorking ? '#22d3ee' : isDone ? '#10b981' : dossier.accentHex}
          strokeWidth="1.2"
        />
        <line x1="20" y1="17.2" x2="31" y2="17.2" stroke={isWorking ? '#22d3ee' : dossier.accentHex} strokeWidth="1" />

        {/* HEADSET MIC */}
        <path d="M 18 18 C 16 20, 18 24, 21 24" fill="none" stroke="#64748b" strokeWidth="1" />
        <circle cx="22" cy="24" r="1" fill={isWorking ? '#ef4444' : '#22c55e'} />

        {/* UPPER BODY: TAILORED TECH JACKET / HOODIE */}
        <path
          d="M 13 48 L 16 28 C 17 26, 33 26, 34 28 L 37 48 C 36 50, 14 50, 13 48 Z"
          fill={`url(#jacket-${dossier.id})`}
          stroke="#334155"
          strokeWidth="1"
        />

        {/* INNER SHIRT / TECH TURTLENECK */}
        <polygon points="21,28 29,28 25,37" fill="#0f172a" />

        {/* LANYARD BADGE WITH COLOR ACCENT */}
        <line x1="25" y1="28" x2="25" y2="38" stroke={dossier.accentHex} strokeWidth="1" />
        <rect x="23" y="38" width="4" height="5.5" rx="0.5" fill="#e2e8f0" stroke="#0f172a" strokeWidth="0.5" />
        <rect x="23.5" y="38.5" width="3" height="1.5" fill={dossier.accentHex} />

        {/* ARMS & HANDS */}
        {isWorking ? (
          // Hands extended forward typing
          <g>
            <path d="M 16 30 L 22 40 L 28 39" fill="none" stroke={`url(#jacket-${dossier.id})`} strokeWidth="3.5" strokeLinecap="round" />
            <circle cx="29" cy="39" r="1.8" fill="#fcd5ce" />
            <path d="M 34 30 L 30 40 L 25 39" fill="none" stroke={`url(#jacket-${dossier.id})`} strokeWidth="3.5" strokeLinecap="round" />
            <circle cx="24" cy="39" r="1.8" fill="#fcd5ce" />
          </g>
        ) : activity === 'drinking' ? (
          // One hand to chest with coffee
          <g>
            <path d="M 16 30 L 14 42" fill="none" stroke={`url(#jacket-${dossier.id})`} strokeWidth="3.5" strokeLinecap="round" />
            <circle cx="14" cy="43" r="1.8" fill="#fcd5ce" />
            <path d="M 34 30 L 30 35 L 26 28" fill="none" stroke={`url(#jacket-${dossier.id})`} strokeWidth="3.5" strokeLinecap="round" />
            <circle cx="26" cy="27" r="1.8" fill="#fcd5ce" />
          </g>
        ) : isMoving ? (
          // Walking swing arms
          <g>
            <path d="M 16 30 L 12 43" fill="none" stroke={`url(#jacket-${dossier.id})`} strokeWidth="3.5" strokeLinecap="round" />
            <circle cx="12" cy="44" r="1.8" fill="#fcd5ce" />
            <path d="M 34 30 L 38 41" fill="none" stroke={`url(#jacket-${dossier.id})`} strokeWidth="3.5" strokeLinecap="round" />
            <circle cx="38" cy="42" r="1.8" fill="#fcd5ce" />
          </g>
        ) : (
          // Relaxed standing / idle arms
          <g>
            <path d="M 16 30 L 14 44" fill="none" stroke={`url(#jacket-${dossier.id})`} strokeWidth="3.5" strokeLinecap="round" />
            <circle cx="14" cy="45" r="1.8" fill="#fcd5ce" />
            <path d="M 34 30 L 36 44" fill="none" stroke={`url(#jacket-${dossier.id})`} strokeWidth="3.5" strokeLinecap="round" />
            <circle cx="36" cy="45" r="1.8" fill="#fcd5ce" />
          </g>
        )}

        {/* LEGS: MODERN SLACKS & SNEAKERS */}
        {isMoving ? (
          // Animated Stride Legs
          <g>
            <line x1="20" y1="49" x2="16" y2="72" stroke="#1e293b" strokeWidth="4.5" strokeLinecap="round" />
            {/* Sneaker 1 */}
            <path d="M 14 72 L 19 72 L 19 75 L 12 75 Z" fill="#e2e8f0" stroke="#0f172a" strokeWidth="0.8" />
            <line x1="29" y1="49" x2="33" y2="72" stroke="#0f172a" strokeWidth="4.5" strokeLinecap="round" />
            {/* Sneaker 2 */}
            <path d="M 31 72 L 36 72 L 36 75 L 29 75 Z" fill="#e2e8f0" stroke="#0f172a" strokeWidth="0.8" />
          </g>
        ) : (
          // Standing legs
          <g>
            <line x1="20" y1="49" x2="19" y2="72" stroke="#1e293b" strokeWidth="4.5" strokeLinecap="round" />
            <path d="M 16 72 L 22 72 L 22 75 L 15 75 Z" fill="#f8fafc" stroke="#0f172a" strokeWidth="0.8" />
            <line x1="29" y1="49" x2="30" y2="72" stroke="#1e293b" strokeWidth="4.5" strokeLinecap="round" />
            <path d="M 27 72 L 33 72 L 33 75 L 26 75 Z" fill="#f8fafc" stroke="#0f172a" strokeWidth="0.8" />
          </g>
        )}
      </svg>
    </div>
  );
};

// Tactical Workstation Pod (Curved Dual Monitors + Keyboard + Clean Station Signboard)
const WorkstationPod: React.FC<{
  x: number;
  y: number;
  stationName: string;
  accentColor: string;
  isOccupied: boolean;
  screenGlow?: string;
}> = ({ x, y, stationName, accentColor, isOccupied, screenGlow = '#06b6d4' }) => (
  <div
    className="absolute pointer-events-none transition-all duration-300 z-10"
    style={{
      left: `${x}%`,
      top: `${y}%`,
      transform: 'translate(-50%, -40%)'
    }}
  >
    <div className="flex flex-col items-center">
      {/* Dual Curved High-Tech Monitors */}
      <div className="flex items-end gap-1 mb-0.5">
        <div
          className="w-10 h-6 rounded-xs bg-[#030712] border border-slate-700/80 flex flex-col justify-between p-1 shadow-md -rotate-3"
          style={{ boxShadow: `0 0 12px ${screenGlow}30` }}
        >
          <div className="w-full h-1 bg-slate-800 rounded-xs flex gap-0.5 px-0.5 items-center">
            <div className="w-1.5 h-0.5 rounded-full bg-emerald-400" />
            <div className="w-1.5 h-0.5 rounded-full bg-cyan-400" />
          </div>
          <div className="space-y-0.5">
            <div className="w-5/6 h-0.5 rounded-full" style={{ backgroundColor: screenGlow }} />
            <div className="w-2/3 h-0.5 rounded-full bg-slate-700" />
          </div>
        </div>

        <div
          className="w-10 h-6 rounded-xs bg-[#030712] border border-slate-700/80 flex flex-col justify-between p-1 shadow-md rotate-3"
          style={{ boxShadow: `0 0 12px ${screenGlow}30` }}
        >
          <div className="w-full h-1 bg-slate-800 rounded-xs flex gap-0.5 px-0.5 items-center">
            <div className="w-1.5 h-0.5 rounded-full bg-cyan-400" />
            <div className="w-1.5 h-0.5 rounded-full bg-purple-400" />
          </div>
          <div className="space-y-0.5">
            <div className="w-full h-0.5 rounded-full" style={{ backgroundColor: screenGlow }} />
            <div className="w-3/4 h-0.5 rounded-full bg-slate-700" />
          </div>
        </div>
      </div>

      {/* Desk Surface & Keyboard */}
      <div
        className="w-24 h-4 rounded-sm bg-gradient-to-b from-slate-800 to-slate-900 border-t-2 shadow-lg flex items-center justify-center relative"
        style={{ borderTopColor: accentColor }}
      >
        <div className="w-10 h-1.5 bg-slate-950 rounded-xs border border-slate-800" />
      </div>

      {/* Station Signboard & Chair (visible when agent roams away) */}
      {!isOccupied ? (
        <div className="flex flex-col items-center mt-1">
          <div className="w-6 h-4 rounded-t-md bg-slate-800/90 border border-slate-700 flex flex-col items-center shadow-inner">
            <div className="w-4 h-1 bg-slate-900 rounded-xs mt-0.5" />
          </div>
          <div className="mt-1 px-2 py-0.5 rounded bg-slate-950/90 border border-slate-800 shadow text-[9px] font-mono font-bold text-slate-400 tracking-wider uppercase whitespace-nowrap">
            {stationName}
          </div>
        </div>
      ) : (
        <div className="h-4" />
      )}
    </div>
  </div>
);

export default function VirtualSoc() {
  const [soundEnabled, setSoundEnabled] = useState(() => localStorage.getItem('virtual_soc_sound') === 'true');
  const [defcon, setDefcon] = useState<DefconLevel>(2);
  const [isDrillActive, setIsDrillActive] = useState(false);
  const [drillStage, setDrillStage] = useState('');
  const [freeRoamEnabled, setFreeRoamEnabled] = useState(true);

  // Fluctuating EPS
  const [epsRate, setEpsRate] = useState(14820);
  const [coffeeActive, setCoffeeActive] = useState(false);
  const [coffeeRounds, setCoffeeRounds] = useState(0);

  // Modals, Hover & Terminals
  const [serverModal, setServerModal] = useState(false);
  const [edrModal, setEdrModal] = useState(false);
  const [activeTerminal, setActiveTerminal] = useState<string | null>(null);
  const [hoveredAgent, setHoveredAgent] = useState<string | null>(null);
  const [activeSpeakingAgent, setActiveSpeakingAgent] = useState<string | null>(null);
  const [terminalInput, setTerminalInput] = useState('');
  const [terminalHistory, setTerminalHistory] = useState<string[]>([]);

  // Telemetry from backend
  const [edrStats, setEdrStats] = useState({ total: 0, isolated: 0 });
  const [edrAgentsList, setEdrAgentsList] = useState<any[]>([]);
  const [dbStats, setDbStats] = useState({ incidents: 0, maliciousIps: 0, threatScore: 0 });

  // Live Enterprise Artifacts State (Real DB Backed)
  const [artifacts, setArtifacts] = useState<SocArtifact[]>([]);
  const [artifactsLoading, setArtifactsLoading] = useState(true);
  const [artifactsFilter, setArtifactsFilter] = useState<'ALL' | 'IP' | 'FILE' | 'CANARY' | 'ENDPOINT'>('ALL');
  const [isArtifactsDrawerOpen, setIsArtifactsDrawerOpen] = useState(true);
  const [activeAssignMenuId, setActiveAssignMenuId] = useState<string | null>(null);

  const fetchArtifacts = useCallback(async () => {
    try {
      setArtifactsLoading(true);
      const res = await api.get('/threats/artifacts');
      if (res.data && Array.isArray(res.data)) {
        setArtifacts(res.data);
      }
    } catch (err) {
      console.error('Failed to load real SOC artifacts:', err);
    } finally {
      setArtifactsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchArtifacts();
    const interval = setInterval(fetchArtifacts, 15000);
    return () => clearInterval(interval);
  }, [fetchArtifacts]);

  const filteredArtifacts = useMemo(() => {
    if (artifactsFilter === 'ALL') return artifacts;
    if (artifactsFilter === 'IP') return artifacts.filter(a => a.type === 'ip');
    if (artifactsFilter === 'FILE') return artifacts.filter(a => a.type === 'file' || a.type === 'hash');
    if (artifactsFilter === 'CANARY') return artifacts.filter(a => a.type === 'canary');
    if (artifactsFilter === 'ENDPOINT') return artifacts.filter(a => a.type === 'endpoint');
    return artifacts;
  }, [artifacts, artifactsFilter]);

  // Checklist of active reasoning steps
  const [tasks, setTasks] = useState<Record<string, { step: string; status: 'working' | 'done' }[]>>({
    intel: [], triage: [], hunter: [], response: [], forensics: []
  });

  // Recent Chatter log
  const [chatterLogs, setChatterLogs] = useState<{ id: string; agent: string; text: string; time: string; color: string }[]>([
    { id: '1', agent: 'ALICE', text: 'Scanning ingress pipeline. 0 anomalies detected.', time: 'Just now', color: '#38bdf8' },
    { id: '2', agent: 'DAVE', text: 'AlienVault OTX pulse synced with 12 new indicators.', time: '1m ago', color: '#c084fc' },
    { id: '3', agent: 'BOB', text: 'PowerShell heuristic query running in background.', time: '2m ago', color: '#34d399' }
  ]);

  const socketRef = useRef<Socket | null>(null);

  // Agent Dossiers with exact blueprint desk positions
  const dossiers: Record<string, AgentDossier> = useMemo(() => ({
    manager: {
      id: 'manager',
      name: "Commander Vance",
      gender: 'male',
      role: "COMMANDER",
      title: "SOC Operations Director",
      specialty: "Mission Command & High-Level Escalation",
      color: "text-amber-400",
      accentHex: "#f59e0b",
      jacketColor: "#78350f",
      hairColor: "#94a3b8",
      hairStyle: "director",
      deskPos: { x: 13, y: 24 }
    },
    intel: {
      id: 'intel',
      name: "Dave Chen",
      gender: 'male',
      role: "THREAT INTEL",
      title: "Lead Threat Intelligence Analyst",
      specialty: "Dark Web Attribution, IOC Ingestion & STIX/TAXII",
      color: "text-purple-400",
      accentHex: "#a855f7",
      jacketColor: "#581c87",
      hairColor: "#0f172a",
      hairStyle: "short",
      deskPos: { x: 50, y: 20 }
    },
    triage: {
      id: 'triage',
      name: "Alice Wright",
      gender: 'female',
      role: "TRIAGE ANALYST",
      title: "Autonomous Tier-1 SOC Specialist",
      specialty: "Phishing Analysis, Snort Correlator, SIEM Heuristics",
      color: "text-cyan-400",
      accentHex: "#06b6d4",
      jacketColor: "#0e7490",
      hairColor: "#78350f",
      hairStyle: "ponytail",
      deskPos: { x: 38, y: 68 }
    },
    hunter: {
      id: 'hunter',
      name: "Bob Ramirez",
      gender: 'male',
      role: "THREAT HUNTER",
      title: "Lead Proactive Threat Hunter",
      specialty: "Kernel Anomaly Detection, Sysmon Heuristics",
      color: "text-emerald-400",
      accentHex: "#10b981",
      jacketColor: "#065f46",
      hairColor: "#172554",
      hairStyle: "short",
      deskPos: { x: 62, y: 68 }
    },
    response: {
      id: 'response',
      name: "Charlie Price",
      gender: 'male',
      role: "INCIDENT RESPONDER",
      title: "Autonomous Host & Network Responder",
      specialty: "Host Quarantine, Firewall Ingress Filtering",
      color: "text-red-400",
      accentHex: "#ef4444",
      jacketColor: "#991b1b",
      hairColor: "#451a03",
      hairStyle: "curly",
      deskPos: { x: 50, y: 84 }
    },
    forensics: {
      id: 'forensics',
      name: "Eve Lin",
      gender: 'female',
      role: "MALWARE SPECIALIST",
      title: "Reverse Engineer & Static Analyst",
      specialty: "Entropy Scanning, UPX Disassembly, Sandbox Sandboxing",
      color: "text-fuchsia-400",
      accentHex: "#c084fc",
      jacketColor: "#701a75",
      hairColor: "#020617",
      hairStyle: "bun",
      deskPos: { x: 13, y: 74 }
    },
    platform: {
      id: 'platform',
      name: "Frank Thorne",
      gender: 'male',
      role: "SIEM ARCHITECT",
      title: "Data Lake & Cluster Administrator",
      specialty: "Kafka Ingest Streams, Elastic Cluster Health",
      color: "text-slate-400",
      accentHex: "#94a3b8",
      jacketColor: "#334155",
      hairColor: "#334155",
      hairStyle: "short",
      deskPos: { x: 87, y: 84 }
    }
  }), []);

  // Roaming Waypoints across the Facility Architectural Blueprint
  const waypoints = useMemo(() => [
    { name: 'Espresso Bar', x: 83, y: 23, activity: 'drinking' as HumanActivity },
    { name: 'Water Cooler', x: 91, y: 25, activity: 'drinking' as HumanActivity },
    { name: 'Holographic Radar North', x: 50, y: 38, activity: 'inspecting' as HumanActivity },
    { name: 'Holographic Radar South', x: 50, y: 58, activity: 'inspecting' as HumanActivity },
    { name: 'Server Cluster Alpha', x: 82, y: 66, activity: 'inspecting' as HumanActivity },
    { name: 'Server Cluster Beta', x: 92, y: 66, activity: 'inspecting' as HumanActivity },
    { name: 'Strategy Whiteboard', x: 13, y: 40, activity: 'inspecting' as HumanActivity },
    { name: 'Forensics Sandbox', x: 13, y: 86, activity: 'inspecting' as HumanActivity },
    { name: 'Main Corridor West', x: 32, y: 48, activity: 'idle' as HumanActivity },
    { name: 'Main Corridor East', x: 68, y: 48, activity: 'idle' as HumanActivity }
  ], []);

  // Agent State & Live Dynamic Positioning
  const [agents, setAgents] = useState<Record<string, {
    x: number;
    y: number;
    targetX: number;
    targetY: number;
    isMoving: boolean;
    facing: 'left' | 'right';
    state: AgentState;
    activity: HumanActivity;
    locationName: string;
    activeThought: string;
  }>>(() => {
    const init: Record<string, any> = {};
    Object.keys(dossiers).forEach(key => {
      init[key] = {
        x: dossiers[key].deskPos.x,
        y: dossiers[key].deskPos.y,
        targetX: dossiers[key].deskPos.x,
        targetY: dossiers[key].deskPos.y,
        isMoving: false,
        facing: 'right',
        state: 'IDLE',
        activity: 'typing',
        locationName: 'At Workstation',
        activeThought: 'Station operational.'
      };
    });
    return init;
  });

  // Smooth Movement Tick Loop (60 FPS)
  useEffect(() => {
    const moveInterval = setInterval(() => {
      setAgents(prev => {
        let changed = false;
        const next = { ...prev };

        Object.keys(next).forEach(key => {
          const a = next[key];
          if (!a.isMoving) return;

          const dx = a.targetX - a.x;
          const dy = a.targetY - a.y;
          const dist = Math.sqrt(dx * dx + dy * dy);

          if (dist < 0.6) {
            // Arrived at destination
            changed = true;
            next[key] = {
              ...a,
              x: a.targetX,
              y: a.targetY,
              isMoving: false,
              activity: (a.targetX === dossiers[key].deskPos.x && a.targetY === dossiers[key].deskPos.y)
                ? 'typing'
                : a.activity
            };
          } else {
            // Step forward smoothly
            changed = true;
            const speed = isDrillActive ? 1.4 : 0.6; // Sprint if red team drill!
            const stepX = (dx / dist) * speed;
            const stepY = (dy / dist) * speed;

            next[key] = {
              ...a,
              x: a.x + stepX,
              y: a.y + stepY,
              facing: dx >= 0 ? 'right' : 'left'
            };
          }
        });

        return changed ? next : prev;
      });
    }, 50);

    return () => clearInterval(moveInterval);
  }, [dossiers, isDrillActive]);

  // Autonomous Roaming AI Logic (decide when to wander, chat, or grab espresso)
  useEffect(() => {
    if (!freeRoamEnabled || isDrillActive) return;

    const wanderInterval = setInterval(() => {
      const keys = Object.keys(dossiers);
      // Pick a random analyst
      const randomKey = keys[Math.floor(Math.random() * keys.length)];

      setAgents(prev => {
        const agent = prev[randomKey];
        // If agent is actively working on a real threat, keep them at desk!
        if (agent.state === 'WORKING') return prev;

        const isCurrentlyAtDesk = (
          Math.abs(agent.x - dossiers[randomKey].deskPos.x) < 2 &&
          Math.abs(agent.y - dossiers[randomKey].deskPos.y) < 2
        );

        if (isCurrentlyAtDesk) {
          // 65% chance to wander to a facility waypoint
          if (Math.random() < 0.65) {
            const dest = waypoints[Math.floor(Math.random() * waypoints.length)];
            return {
              ...prev,
              [randomKey]: {
                ...agent,
                targetX: dest.x,
                targetY: dest.y,
                isMoving: true,
                activity: dest.activity,
                locationName: dest.name,
                activeThought: dest.activity === 'drinking'
                  ? 'Stepping out for a quick espresso...'
                  : dest.name.includes('Radar')
                  ? 'Examining the global threat radar...'
                  : 'Inspecting server telemetry...'
              }
            };
          }
        } else {
          // Agent is out roaming: 70% chance to return to desk
          return {
            ...prev,
            [randomKey]: {
              ...agent,
              targetX: dossiers[randomKey].deskPos.x,
              targetY: dossiers[randomKey].deskPos.y,
              isMoving: true,
              activity: 'walking',
              locationName: 'Returning to Desk',
              activeThought: 'Heading back to battle station.'
            }
          };
        }

        return prev;
      });
    }, 6000);

    return () => clearInterval(wanderInterval);
  }, [dossiers, waypoints, freeRoamEnabled, isDrillActive]);

  // Periodic ambient banter updates
  const ambientQuotes = useMemo(() => ({
    manager: [
      'Shift report looks healthy. Keep up the vigilance.',
      'DEFCON posture confirmed with CISO office.',
      'Verifying autonomous playbook SLA compliance.'
    ],
    intel: [
      'Correlating new APT29 C2 indicators...',
      'AlienVault pulse shows 14 Tor exit nodes active.',
      'VirusTotal API rate limit: 120ms latency.',
      'Dark web paste monitor cleared: 0 leaked credentials.'
    ],
    triage: [
      'Snort alert 24003 triaged: Benign beacon.',
      'Phishing heuristic confidence: 98.2%.',
      'Attachment macro analysis: Clean docx, no payload.',
      'Spike in failed Kerberos logins on domain controller.'
    ],
    hunter: [
      'Hunting LOLBAS techniques in PowerShell logs...',
      'Registry Run keys audited across 64 endpoints.',
      'Sigma rule #142 matched 0 anomalies.',
      'Process tree svchost.exe looks clean.'
    ],
    response: [
      'EDR network quarantine ready.',
      'Firewall rule 4096 applied globally.',
      'Zero unauthorized outbound connections detected.',
      'Isolation payload primed for instant dispatch.'
    ],
    forensics: [
      'Shannon entropy check: 7.84 on dumped binary.',
      'Extracted 3 hardcoded IPs from malware strings.',
      'Virtual sandbox memory snapshot taken.',
      'Disassembly reveals suspicious XOR routine.'
    ],
    platform: [
      'PostgreSQL query latency: 1.2ms average.',
      'Redis broker queue optimal: 0 backpressure.',
      '99.99% pipeline uptime this billing cycle.',
      'Elasticsearch index hot-warm shards balanced.'
    ]
  }), []);

  useEffect(() => {
    const quoteInterval = setInterval(() => {
      const keys = Object.keys(ambientQuotes) as (keyof typeof ambientQuotes)[];
      const randomKey = keys[Math.floor(Math.random() * keys.length)];
      const quotes = ambientQuotes[randomKey];
      const chosen = quotes[Math.floor(Math.random() * quotes.length)];

      setAgents(prev => {
        if (!prev[randomKey]) return prev;
        return {
          ...prev,
          [randomKey]: {
            ...prev[randomKey],
            activeThought: chosen
          }
        };
      });

      // Highlight speaking agent for 4.5 seconds with speech bubble
      setActiveSpeakingAgent(randomKey);
      setTimeout(() => {
        setActiveSpeakingAgent(curr => curr === randomKey ? null : curr);
      }, 4500);

      const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      setChatterLogs(prev => [
        {
          id: Math.random().toString(),
          agent: dossiers[randomKey].name.toUpperCase(),
          text: chosen,
          time: timeStr,
          color: dossiers[randomKey].accentHex
        },
        ...prev.slice(0, 19)
      ]);
    }, 7000);

    return () => clearInterval(quoteInterval);
  }, [ambientQuotes, dossiers]);

  // Fluctuating EPS simulation
  useEffect(() => {
    const epsInterval = setInterval(() => {
      setEpsRate(prev => {
        const delta = Math.floor(Math.random() * 400) - 200;
        return Math.max(12000, Math.min(22000, prev + delta));
      });
    }, 2000);
    return () => clearInterval(epsInterval);
  }, []);

  // Fetch telemetry & establish Socket.IO
  useEffect(() => {
    const fetchEDR = async () => {
      try {
        const res = await api.get('/edr/agents');
        setEdrAgentsList(res.data);
        setEdrStats({
          total: res.data.length,
          isolated: res.data.filter((a: { status: string }) => a.status === 'Isolated').length
        });
      } catch {
        // Fallback or silent fail
      }
    };

    const fetchDbStats = async () => {
      try {
        const res = await api.get('/dashboard/stats');
        setDbStats({
          incidents: res.data.todaysIncidents,
          maliciousIps: res.data.maliciousIps,
          threatScore: res.data.threatScore
        });
      } catch {
        // Fallback or silent fail
      }
    };

    fetchEDR();
    fetchDbStats();

    const edrInterval = setInterval(fetchEDR, 6000);
    const dbInterval = setInterval(fetchDbStats, 10000);

    const socketURL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api').replace('/api', '');
    const socket = io(socketURL, { transports: ['websocket', 'polling'] });
    socketRef.current = socket;

    socket.on('agent_step', (data: { agent: string; step: string; status: 'working' | 'done' }) => {
      playSoundEffect(data.status === 'done' ? 'success' : 'blip', soundEnabled);

      setAgents(prev => {
        if (!prev[data.agent]) return prev;
        // Bring agent immediately back to desk to work!
        return {
          ...prev,
          [data.agent]: {
            ...prev[data.agent],
            state: data.status === 'working' ? 'WORKING' : 'DONE',
            targetX: dossiers[data.agent].deskPos.x,
            targetY: dossiers[data.agent].deskPos.y,
            isMoving: prev[data.agent].x !== dossiers[data.agent].deskPos.x || prev[data.agent].y !== dossiers[data.agent].deskPos.y,
            activity: 'typing',
            activeThought: data.step
          }
        };
      });

      setTasks(prev => {
        const agentTasks = [...(prev[data.agent] || [])];
        const existingIdx = agentTasks.findIndex(t => t.step === data.step);
        if (existingIdx >= 0) {
          agentTasks[existingIdx].status = data.status;
        } else {
          agentTasks.push({ step: data.step, status: data.status });
        }
        return { ...prev, [data.agent]: agentTasks };
      });

      if (data.status === 'done') {
        setTimeout(() => {
          setAgents(prev => {
            if (!prev[data.agent]) return prev;
            return {
              ...prev,
              [data.agent]: {
                ...prev[data.agent],
                state: 'IDLE'
              }
            };
          });
          setTasks(prev => ({ ...prev, [data.agent]: [] }));
        }, 5000);
      }
    });

    return () => {
      clearInterval(edrInterval);
      clearInterval(dbInterval);
      socket.disconnect();
    };
  }, [soundEnabled, dossiers]);

  // Dispense Coffee Animation
  const handleBrewCoffee = () => {
    playSoundEffect('coffee', soundEnabled);
    setCoffeeRounds(prev => prev + 1);
    setCoffeeActive(true);

    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    setChatterLogs(prev => [
      {
        id: Math.random().toString(),
        agent: 'LOUNGE BOT',
        text: '☕ Fresh Espresso brewed! All roaming agents energized.',
        time: timeStr,
        color: '#f59e0b'
      },
      ...prev
    ]);

    setTimeout(() => setCoffeeActive(false), 9000);
  };

  // Call All Agents back to their battle stations
  const handleCallAllToStations = useCallback(() => {
    playSoundEffect('alert', soundEnabled);
    setAgents(prev => {
      const next = { ...prev };
      Object.keys(next).forEach(k => {
        next[k] = {
          ...next[k],
          targetX: dossiers[k].deskPos.x,
          targetY: dossiers[k].deskPos.y,
          isMoving: true,
          activity: 'typing',
          locationName: 'Returning to Workstation',
          activeThought: 'Recalled to battle station.'
        };
      });
      return next;
    });
  }, [soundEnabled, dossiers]);

  // Run Simulated Incursion Drill across the floor
  const handleSimulateIncursion = useCallback(() => {
    if (isDrillActive) return;
    setIsDrillActive(true);
    setDefcon(1);
    playSoundEffect('alert', soundEnabled);

    // Recall everybody to desk immediately
    handleCallAllToStations();

    setDrillStage('Phase 1: Ingress Alarm Tripped (IP: 198.51.100.44)');
    setAgents(prev => ({
      ...prev,
      intel: { ...prev.intel, state: 'WORKING', activeThought: 'Querying C2 threat feeds...' }
    }));

    setTimeout(() => {
      playSoundEffect('blip', soundEnabled);
      setDrillStage('Phase 2: Alice triaging malicious payload...');
      setAgents(prev => ({
        ...prev,
        intel: { ...prev.intel, state: 'DONE' },
        triage: { ...prev.triage, state: 'WORKING', activeThought: 'Static analysis: Cobalt Strike payload!' }
      }));
    }, 2500);

    setTimeout(() => {
      playSoundEffect('blip', soundEnabled);
      setDrillStage('Phase 3: Bob hunting active beacons across the Fleet...');
      setAgents(prev => ({
        ...prev,
        triage: { ...prev.triage, state: 'DONE' },
        hunter: { ...prev.hunter, state: 'WORKING', activeThought: 'Found beacon PID 4912 on WIN-DESK-42.' }
      }));
    }, 5000);

    setTimeout(() => {
      playSoundEffect('blip', soundEnabled);
      setDrillStage('Phase 4: Charlie dispatching host isolation...');
      setAgents(prev => ({
        ...prev,
        hunter: { ...prev.hunter, state: 'DONE' },
        response: { ...prev.response, state: 'WORKING', activeThought: 'Host WIN-DESK-42 quarantined.' }
      }));
    }, 7500);

    setTimeout(() => {
      playSoundEffect('success', soundEnabled);
      setDrillStage('Phase 5: Eve analyzing memory dump in sandbox...');
      setAgents(prev => ({
        ...prev,
        response: { ...prev.response, state: 'DONE' },
        forensics: { ...prev.forensics, state: 'WORKING', activeThought: 'Sandbox analysis: Threat neutralized!' }
      }));
    }, 10000);

    setTimeout(() => {
      setDrillStage('✅ THREAT MITIGATED: Facility secure.');
      setAgents(prev => ({
        ...prev,
        forensics: { ...prev.forensics, state: 'DONE' }
      }));
      setDefcon(2);
    }, 12500);

    setTimeout(() => {
      setIsDrillActive(false);
      setDrillStage('');
      setAgents(prev => {
        const next = { ...prev };
        Object.keys(next).forEach(k => {
          next[k] = { ...next[k], state: 'IDLE' };
        });
        return next;
      });
    }, 15000);
  }, [isDrillActive, soundEnabled, handleCallAllToStations]);

  // Real Local SOAR Assignment Dispatch
  const handleAssignArtifact = async (artifact: SocArtifact, targetAgentId: string) => {
    playSoundEffect('alert', soundEnabled);
    setActiveAssignMenuId(null);

    // Send agent to desk and set working
    setAgents(prev => ({
      ...prev,
      [targetAgentId]: {
        ...prev[targetAgentId],
        targetX: dossiers[targetAgentId].deskPos.x,
        targetY: dossiers[targetAgentId].deskPos.y,
        isMoving: true,
        state: 'WORKING',
        activeThought: `Investigating ${artifact.type.toUpperCase()}: ${artifact.indicator}...`
      }
    }));

    try {
      const res = await api.post('/threats/artifacts/assign', {
        artifact_id: artifact.id,
        agent_id: targetAgentId,
        indicator: artifact.indicator
      });

      if (res.data?.success) {
        playSoundEffect('success', soundEnabled);
        const actionThought = res.data.thought;

        setAgents(prev => ({
          ...prev,
          [targetAgentId]: {
            ...prev[targetAgentId],
            state: 'WORKING',
            activeThought: actionThought
          }
        }));

        const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        setChatterLogs(prev => [
          {
            id: Math.random().toString(),
            agent: dossiers[targetAgentId].name.toUpperCase(),
            text: actionThought,
            time: timeStr,
            color: dossiers[targetAgentId].accentHex
          },
          ...prev
        ]);

        // Update status locally
        setArtifacts(prev => prev.map(a => a.id === artifact.id ? { ...a, status: res.data.status } : a));

        setTimeout(() => {
          setAgents(prev => ({
            ...prev,
            [targetAgentId]: { ...prev[targetAgentId], state: 'DONE' }
          }));
        }, 5000);

        setTimeout(() => {
          setAgents(prev => ({
            ...prev,
            [targetAgentId]: { ...prev[targetAgentId], state: 'IDLE', activeThought: 'Station operational.' }
          }));
        }, 10000);
      }
    } catch (err) {
      console.error('Error assigning artifact:', err);
    }
  };

  // Handle Drag & Drop of real threat artifacts onto roaming agent figures
  const handleDragStart = (e: React.DragEvent, artifact: SocArtifact) => {
    e.dataTransfer.setData('application/json', JSON.stringify(artifact));
    playSoundEffect('click', soundEnabled);
  };

  const handleDropOnAgent = async (e: React.DragEvent, agentId: string) => {
    e.preventDefault();
    const dataStr = e.dataTransfer.getData('application/json');
    if (!dataStr) return;

    try {
      const artifact = JSON.parse(dataStr) as SocArtifact;
      handleAssignArtifact(artifact, agentId);
    } catch {
      // Fallback
    }
  };

  // Submit command to agent terminal
  const handleTerminalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!terminalInput.trim() || !activeTerminal) return;

    const cmd = terminalInput;
    setTerminalInput('');
    playSoundEffect('click', soundEnabled);
    setTerminalHistory(prev => [
      ...prev,
      `$ ${cmd}`,
      `[${dossiers[activeTerminal].name.toUpperCase()}] Directive acknowledged. Applying SOAR triage...`
    ]);

    try {
      const res = await api.post('/threats/artifacts/assign', {
        artifact_id: 'directive',
        agent_id: activeTerminal,
        indicator: cmd
      });
      if (res.data?.thought) {
        setTerminalHistory(prev => [
          ...prev,
          `> ${res.data.thought}`
        ]);
        setAgents(prev => ({
          ...prev,
          [activeTerminal]: {
            ...prev[activeTerminal],
            activeThought: res.data.thought
          }
        }));
      }
    } catch {
      setTerminalHistory(prev => [...prev, `[-] Directive logged to internal audit buffer.`]);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-4.25rem)] min-h-[680px] bg-[#070a10] text-slate-200 font-sans relative overflow-hidden select-none -m-6">
      {/* Top Futuristic Command Header */}
      <div className="px-6 py-2.5 border-b border-slate-800 bg-[#0b0f19]/95 backdrop-blur-md shadow-md z-30 flex flex-wrap justify-between items-center gap-4 shrink-0">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-lg bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center shadow-[0_0_15px_rgba(6,182,212,0.4)]">
            <Bot className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-mono font-bold text-sm tracking-wider uppercase text-slate-100 flex items-center gap-2">
                Facility Grid Map // Autonomous Humanoid AI Floor
              </h2>
              <span className="px-2 py-0.5 rounded text-[9px] font-mono font-bold bg-cyan-950/80 text-cyan-400 border border-cyan-800/60 flex items-center gap-1">
                <Radio className="w-2.5 h-2.5 animate-pulse" /> 7 ANALYSTS ROAMING
              </span>
            </div>
            <p className="text-slate-400 text-xs">
              Live Human Behaviors • Autonomous Waypoint Pathfinding • Social Conferring & Coffee Runs
            </p>
          </div>
        </div>

        {/* Dynamic Action Controls */}
        <div className="flex items-center gap-3 flex-wrap">
          {/* DEFCON Selector */}
          <div className="flex items-center gap-1 bg-slate-900 border border-slate-800 rounded px-2 py-1">
            <span className="text-[10px] font-mono font-bold text-slate-400 uppercase mr-1">DEFCON:</span>
            {([5, 4, 3, 2, 1] as DefconLevel[]).map((lvl) => (
              <button
                key={lvl}
                onClick={() => {
                  setDefcon(lvl);
                  playSoundEffect(lvl <= 2 ? 'alert' : 'blip', soundEnabled);
                }}
                className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold transition-all ${
                  defcon === lvl
                    ? lvl === 1
                      ? 'bg-red-600 text-white shadow-[0_0_10px_rgba(239,68,68,0.8)]'
                      : lvl === 2
                      ? 'bg-amber-500 text-black shadow-[0_0_10px_rgba(245,158,11,0.8)]'
                      : 'bg-emerald-600 text-white'
                    : 'text-slate-500 hover:text-slate-300'
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>

          {/* Roam Toggle */}
          <button
            onClick={() => {
              const next = !freeRoamEnabled;
              setFreeRoamEnabled(next);
              if (!next) handleCallAllToStations();
            }}
            className={`flex items-center gap-1 px-2.5 py-1.5 rounded border text-xs font-mono transition-colors ${
              freeRoamEnabled
                ? 'bg-cyan-950/50 border-cyan-700 text-cyan-300'
                : 'bg-slate-900 border-slate-800 text-slate-400'
            }`}
            title="Toggle autonomous roaming across facility"
          >
            <Footprints className="w-3.5 h-3.5" />
            <span>{freeRoamEnabled ? 'ROAMING ACTIVE' : 'STATIONS LOCKED'}</span>
          </button>

          {/* Call All to Stations */}
          <button
            onClick={handleCallAllToStations}
            className="flex items-center gap-1 px-2.5 py-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 rounded text-xs font-mono transition-colors"
            title="Recall all agents to their assigned desks"
          >
            <Pause className="w-3 h-3 text-amber-400" />
            <span>RECALL ALL</span>
          </button>

          {/* Sound Toggle */}
          <button
            onClick={() => {
              const next = !soundEnabled;
              setSoundEnabled(next);
              localStorage.setItem('virtual_soc_sound', String(next));
              playSoundEffect('blip', next);
            }}
            className={`p-1.5 rounded border transition-colors ${
              soundEnabled
                ? 'bg-cyan-950/40 border-cyan-700 text-cyan-400'
                : 'bg-slate-900 border-slate-800 text-slate-500 hover:text-slate-300'
            }`}
            title="Toggle Synthesizer Sound Effects"
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>

          {/* Coffee Machine Trigger */}
          <button
            onClick={handleBrewCoffee}
            className="flex items-center gap-1 px-3 py-1.5 bg-amber-950/40 hover:bg-amber-900/60 border border-amber-700/60 text-amber-300 rounded text-xs font-mono font-semibold transition-all active:scale-95"
            title="Brew espresso and invite analysts for coffee"
          >
            <Coffee className="w-3.5 h-3.5 text-amber-400" />
            <span>BREW ESPRESSO ({coffeeRounds})</span>
          </button>

          {/* Red Team Attack Drill */}
          <button
            onClick={handleSimulateIncursion}
            disabled={isDrillActive}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-mono font-bold tracking-wider transition-all shadow-lg active:scale-95 ${
              isDrillActive
                ? 'bg-red-600 text-white animate-pulse shadow-[0_0_20px_rgba(239,68,68,0.7)]'
                : 'bg-gradient-to-r from-red-600 to-rose-700 hover:from-red-500 hover:to-rose-600 text-white border border-red-500/50 shadow-[0_0_15px_rgba(239,68,68,0.4)]'
            }`}
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>{isDrillActive ? 'DRILL IN PROGRESS...' : 'SIMULATE ATTACK'}</span>
          </button>
        </div>
      </div>

      {/* Alert Banner during drills */}
      {isDrillActive && (
        <div className="bg-red-950/95 border-b border-red-800 text-red-200 px-6 py-1 text-xs font-mono flex items-center justify-between z-20 animate-pulse">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-red-400 animate-spin" style={{ animationDuration: '3s' }} />
            <span className="font-bold uppercase tracking-wider text-white">RED TEAM INCURSION SIMULATION:</span>
            <span className="text-red-300">{drillStage}</span>
          </div>
          <span className="text-[10px] bg-red-900/80 px-2 py-0.5 rounded font-bold">ALL ANALYSTS AT STATIONS</span>
        </div>
      )}

      {/* Workspace Area: Evidence Docket (Left) + Architectural Blueprint (Right) */}
      <div className="flex flex-1 min-h-0 overflow-hidden relative">
        {/* NON-OVERLAPPING TACTICAL EVIDENCE DOCKET SIDEBAR */}
        <aside
          className={`border-r border-slate-800/80 bg-[#060a12]/95 backdrop-blur-xl flex flex-col transition-all duration-300 z-30 shrink-0 select-none ${
            isArtifactsDrawerOpen ? 'w-80' : 'w-12'
          }`}
        >
          {/* Header Bar of Docket */}
          <div className="p-3 border-b border-slate-800 flex items-center justify-between shrink-0 bg-[#0b0f19]/60">
            {isArtifactsDrawerOpen ? (
              <>
                <div className="flex items-center gap-2">
                  <Layers className="w-4 h-4 text-cyan-400" />
                  <span className="font-mono font-bold text-xs uppercase tracking-wider text-slate-100">
                    Live Evidence Docket
                  </span>
                  <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-cyan-950/80 text-cyan-300 border border-cyan-800/60">
                    {artifacts.length}
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={fetchArtifacts}
                    disabled={artifactsLoading}
                    className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-cyan-300 transition-colors"
                    title="Refresh Live Artifacts"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${artifactsLoading ? 'animate-spin text-cyan-400' : ''}`} />
                  </button>
                  <button
                    onClick={() => setIsArtifactsDrawerOpen(false)}
                    className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-white transition-colors"
                    title="Collapse Artifacts Docket"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                </div>
              </>
            ) : (
              <button
                onClick={() => setIsArtifactsDrawerOpen(true)}
                className="w-full flex flex-col items-center gap-2 py-2 text-slate-400 hover:text-cyan-400 transition-colors"
                title="Expand Evidence Docket"
              >
                <ChevronRight className="w-4 h-4" />
                <Layers className="w-4 h-4 text-cyan-400 mt-2" />
                <span className="text-[9px] font-mono font-bold tracking-widest uppercase [writing-mode:vertical-lr] rotate-180 text-slate-400 mt-2">
                  ARTIFACTS ({artifacts.length})
                </span>
              </button>
            )}
          </div>

          {/* Expanded Docket Content */}
          {isArtifactsDrawerOpen && (
            <>
              {/* Type Filter Pills */}
              <div className="p-2 border-b border-slate-800/80 flex items-center gap-1 overflow-x-auto text-[9px] font-mono shrink-0 bg-[#090d18]/40">
                {(['ALL', 'IP', 'FILE', 'CANARY', 'ENDPOINT'] as const).map((filter) => (
                  <button
                    key={filter}
                    onClick={() => setArtifactsFilter(filter)}
                    className={`px-2 py-1 rounded transition-colors whitespace-nowrap font-bold ${
                      artifactsFilter === filter
                        ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
                    }`}
                  >
                    {filter}
                  </button>
                ))}
              </div>

              {/* Artifacts List */}
              <div className="flex-1 overflow-y-auto p-2.5 space-y-2">
                {artifactsLoading && artifacts.length === 0 ? (
                  <div className="text-center py-8 text-xs font-mono text-slate-500">
                    <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-cyan-400" />
                    Ingesting active artifacts...
                  </div>
                ) : filteredArtifacts.length === 0 ? (
                  <div className="text-center py-8 text-xs font-mono text-slate-500">
                    No active indicators in this category.
                  </div>
                ) : (
                  filteredArtifacts.map((art) => (
                    <div
                      key={art.id}
                      draggable
                      onDragStart={(e) => handleDragStart(e, art)}
                      className="group relative bg-[#090d18]/90 border border-slate-800 hover:border-cyan-500/50 rounded-xl p-2.5 transition-all shadow-sm hover:shadow-md cursor-grab active:cursor-grabbing"
                    >
                      {/* Top Row: Type Icon & Severity Badge */}
                      <div className="flex items-center justify-between pb-1.5 border-b border-slate-800/60 text-[10px] font-mono">
                        <div className="flex items-center gap-1.5">
                          {art.type === 'ip' && <ShieldAlert className="w-3.5 h-3.5 text-red-400" />}
                          {art.type === 'file' || art.type === 'hash' ? <Lock className="w-3.5 h-3.5 text-purple-400" /> : null}
                          {art.type === 'url' && <Mail className="w-3.5 h-3.5 text-blue-400" />}
                          {art.type === 'canary' && <Key className="w-3.5 h-3.5 text-amber-400" />}
                          {art.type === 'endpoint' && <Monitor className="w-3.5 h-3.5 text-emerald-400" />}
                          <span className="font-bold uppercase tracking-wider text-slate-300">
                            {art.type}
                          </span>
                        </div>
                        <span
                          className={`px-1.5 py-0.5 rounded text-[8px] font-bold uppercase tracking-wider ${
                            art.severity === 'Critical'
                              ? 'bg-red-950/80 text-red-400 border border-red-800/60'
                              : art.severity === 'High'
                              ? 'bg-amber-950/80 text-amber-400 border border-amber-800/60'
                              : 'bg-slate-800 text-slate-300 border border-slate-700'
                          }`}
                        >
                          {art.severity}
                        </span>
                      </div>

                      {/* Main Indicator Readout */}
                      <div className="py-1.5">
                        <div className="text-xs font-mono font-bold text-slate-100 truncate" title={art.indicator}>
                          {art.indicator}
                        </div>
                        <div className="text-[10px] text-slate-400 font-sans truncate mt-0.5" title={art.title}>
                          {art.title}
                        </div>
                      </div>

                      {/* Metadata Row: Source & Confidence */}
                      <div className="flex items-center justify-between pt-1 border-t border-slate-800/60 text-[9px] font-mono text-slate-400">
                        <span className="truncate max-w-[130px]">{art.source}</span>
                        <span className="text-cyan-400 font-bold">{art.confidence}% CONF</span>
                      </div>

                      {/* Action Bar: Drag hint or Quick Assign */}
                      <div className="mt-2 pt-1.5 border-t border-slate-800/60 flex items-center justify-between gap-1">
                        <span className="text-[8px] font-mono text-slate-500 uppercase tracking-wider flex items-center gap-1">
                          Drag onto desk
                        </span>
                        
                        {/* Quick Assign Dropdown Trigger */}
                        <div className="relative">
                          <button
                            onClick={() => setActiveAssignMenuId(curr => curr === art.id ? null : art.id)}
                            className="text-[9px] font-mono px-2 py-0.5 rounded bg-slate-800 hover:bg-cyan-950 hover:text-cyan-300 border border-slate-700 text-slate-300 transition-colors"
                          >
                            Assign ▾
                          </button>

                          {activeAssignMenuId === art.id && (
                            <div className="absolute right-0 bottom-6 w-44 bg-[#0a0f1d] border border-cyan-500/60 rounded-lg shadow-2xl p-1 z-50 animate-in fade-in zoom-in-95">
                              <div className="px-2 py-1 text-[8px] font-mono text-slate-400 border-b border-slate-800 uppercase font-bold">
                                Dispatch to Specialist:
                              </div>
                              {Object.keys(dossiers).map((k) => (
                                <button
                                  key={k}
                                  onClick={() => handleAssignArtifact(art, k)}
                                  className="w-full text-left px-2 py-1 rounded hover:bg-slate-800/70 text-[10px] font-mono flex items-center justify-between text-slate-200 transition-colors"
                                >
                                  <span>{dossiers[k].name}</span>
                                  <span className="text-[8px] text-slate-400" style={{ color: dossiers[k].accentHex }}>
                                    {dossiers[k].role.split(' ')[0]}
                                  </span>
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Bottom Docket Tip */}
              <div className="p-2.5 border-t border-slate-800 text-[9px] font-mono text-slate-400 text-center shrink-0 bg-[#070b13]">
                💡 Tip: Drag artifact onto an analyst figure in the floor plan to trigger autonomous SOAR triage.
              </div>
            </>
          )}
        </aside>

        {/* Master Architectural Floor Plan Workspace (flex-1, ZERO OVERLAY!) */}
        <main
          className="flex-1 min-w-0 min-h-0 p-3 md:p-5 overflow-auto flex items-center justify-center relative select-none"
          style={{
            backgroundImage: `
              radial-gradient(circle at 50% 50%, rgba(14, 165, 233, 0.04) 0%, transparent 70%),
              radial-gradient(${defcon === 1 ? '#ef4444' : '#1e293b'} 1px, transparent 1px)
            `,
            backgroundSize: '100% 100%, 26px 26px'
          }}
        >
          {/* Master Architectural Blueprint Floor Plan */}
          <div
            className={`relative w-full max-w-5xl h-[560px] md:h-[600px] border-2 rounded-2xl shadow-2xl transition-all duration-700 overflow-hidden shrink-0 ${
              defcon === 1
                ? 'border-red-600/80 bg-[#140a0f] shadow-[0_0_60px_rgba(239,68,68,0.35)]'
                : 'border-slate-800/90 bg-[#080c16] shadow-[0_0_50px_rgba(0,0,0,0.9)]'
            }`}
          >
          {/* Architectural Floor Grid Blueprint Texture */}
          <div
            className="absolute inset-0 pointer-events-none opacity-25"
            style={{
              backgroundImage: 'linear-gradient(to right, #38bdf8 1px, transparent 1px), linear-gradient(to bottom, #38bdf8 1px, transparent 1px)',
              backgroundSize: '40px 40px'
            }}
          />

          {/* Subtle Futuristic Underfloor Circuit Layer (Clean, 1px glowing conduits) */}
          <svg className="absolute inset-0 w-full h-full pointer-events-none z-10">
            {/* Concentric Guide Rings Around War Table */}
            <circle cx="50%" cy="48%" r="16%" fill="none" stroke="#0ea5e9" strokeWidth="1" strokeDasharray="4,6" opacity="0.3" />
            <circle cx="50%" cy="48%" r="20%" fill="none" stroke="#0ea5e9" strokeWidth="1" strokeDasharray="6,8" opacity="0.18" />

            {/* Subtle Floor Guide Traces */}
            <line x1="25%" y1="48%" x2="75%" y2="48%" stroke="#0ea5e9" strokeWidth="1" strokeDasharray="4,6" opacity="0.25" />
            <line x1="50%" y1="20%" x2="50%" y2="84%" stroke="#0ea5e9" strokeWidth="1" strokeDasharray="4,6" opacity="0.25" />

            {/* Dynamic Telemetry Pulses */}
            {(agents.hunter?.state === 'WORKING' || agents.triage?.state === 'WORKING' || isDrillActive) && (
              <circle r="3" fill="#38bdf8">
                <animateMotion dur="2.4s" repeatCount="indefinite" path="M 75% 48% L 50% 48%" />
              </circle>
            )}
            {(agents.intel?.state === 'WORKING' || isDrillActive) && (
              <circle r="3" fill="#c084fc">
                <animateMotion dur="2s" repeatCount="indefinite" path="M 50% 20% L 50% 48%" />
              </circle>
            )}
            {(agents.response?.state === 'WORKING' || isDrillActive) && (
              <circle r="3" fill="#f87171">
                <animateMotion dur="1.8s" repeatCount="indefinite" path="M 50% 48% L 50% 84%" />
              </circle>
            )}
          </svg>

          {/* ZONE 1: COMMAND BRIDGE (Top-Left) */}
          <div
            className="absolute rounded-xl border border-amber-500/30 bg-[#090d1a]/90 backdrop-blur-md p-3.5 flex flex-col justify-between shadow-lg"
            style={{ left: '2.5%', top: '2.5%', width: '21%', height: '44%' }}
          >
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <span className="flex items-center gap-1.5 text-xs font-mono font-bold text-amber-300 uppercase tracking-wider whitespace-nowrap">
                <Shield className="w-4 h-4 text-amber-400 shrink-0" />
                COMMAND BRIDGE
              </span>
              <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-amber-950/70 text-amber-400 border border-amber-700/60 shrink-0">
                SEC-01
              </span>
            </div>

            <div className="bg-black/60 border border-slate-800/80 rounded-lg p-2 flex items-center justify-between text-xs font-mono text-slate-300">
              <span>DEFCON STATE:</span>
              <span className="font-bold text-amber-400">LEVEL {defcon}</span>
            </div>

            <div className="text-center text-[10px] font-mono text-slate-400">
              Executive Incident Escalation Suite
            </div>
          </div>

          {/* ZONE 2: FORENSICS LAB (Bottom-Left) */}
          <div
            className="absolute rounded-xl border border-fuchsia-500/30 bg-[#090d1a]/90 backdrop-blur-md p-3.5 flex flex-col justify-between shadow-lg"
            style={{ left: '2.5%', top: '50%', width: '21%', height: '47.5%' }}
          >
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <span className="flex items-center gap-1.5 text-xs font-mono font-bold text-fuchsia-300 uppercase tracking-wider whitespace-nowrap">
                <Lock className="w-4 h-4 text-fuchsia-400 shrink-0" />
                FORENSICS LAB
              </span>
              <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-emerald-950/80 text-emerald-400 border border-emerald-800/60 animate-pulse shrink-0">
                AIRLOCK
              </span>
            </div>

            <div className="bg-black/60 border border-slate-800/80 rounded-lg p-2 flex items-center justify-between text-xs font-mono text-slate-300">
              <span>SANDBOX STATUS:</span>
              <span className="font-bold text-emerald-400">ISOLATED</span>
            </div>

            <div className="text-center text-[10px] font-mono text-slate-400">
              Hex Disassembly & Memory Analysis
            </div>
          </div>

          {/* ZONE 3: CYBER CAFE & BREAK LOUNGE (Top-Right) */}
          <div
            className="absolute rounded-xl border border-cyan-500/30 bg-[#090d1a]/90 backdrop-blur-md p-3.5 flex flex-col justify-between shadow-lg cursor-pointer hover:border-cyan-400/60 transition-colors"
            style={{ left: '76.5%', top: '2.5%', width: '21%', height: '44%' }}
            onClick={() => setEdrModal(true)}
          >
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <span className="flex items-center gap-1.5 text-xs font-mono font-bold text-cyan-300 uppercase tracking-wider whitespace-nowrap">
                <Coffee className="w-4 h-4 text-amber-400 shrink-0" />
                COFFEE LOUNGE
              </span>
              <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-cyan-950/70 text-cyan-400 border border-cyan-700/60 shrink-0">
                EDR
              </span>
            </div>

            {/* Coffee Machine & Water Cooler Furniture */}
            <div className="flex items-center justify-around py-1">
              <div className="flex flex-col items-center">
                <div className="w-10 h-10 bg-amber-950/40 border-2 border-amber-600/80 rounded-xl flex items-center justify-center relative shadow-md">
                  <Coffee className="w-5 h-5 text-amber-400" />
                  {coffeeActive && <span className="absolute -top-3 text-xs text-amber-300 font-bold animate-bounce">☕~</span>}
                </div>
                <span className="text-[10px] font-mono text-amber-300 font-bold mt-1">Espresso Bar</span>
              </div>

              <div className="flex flex-col items-center">
                <div className="w-8 h-10 bg-cyan-950/40 border-2 border-cyan-600/80 rounded-xl flex flex-col items-center justify-center shadow-md">
                  <div className="w-4 h-4 rounded-full bg-cyan-400/90 shadow-sm" />
                  <div className="w-5 h-2 bg-slate-800 mt-1 rounded-xs" />
                </div>
                <span className="text-[10px] font-mono text-cyan-300 font-bold mt-1">Water Cooler</span>
              </div>
            </div>

            <div className="bg-black/60 border border-slate-800 rounded-lg p-1.5 text-center text-xs font-mono text-cyan-300 font-bold">
              {edrStats.total} Endpoints Monitored
            </div>
          </div>

          {/* ZONE 4: DATA VAULT & SERVER CLUSTER (Bottom-Right) */}
          <div
            className="absolute rounded-xl border border-emerald-500/30 bg-[#090d1a]/90 backdrop-blur-md p-3.5 flex flex-col justify-between shadow-lg cursor-pointer hover:border-emerald-400/60 transition-colors"
            style={{ left: '76.5%', top: '50%', width: '21%', height: '47.5%' }}
            onClick={() => setServerModal(true)}
          >
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <span className="flex items-center gap-1.5 text-xs font-mono font-bold text-emerald-300 uppercase tracking-wider whitespace-nowrap">
                <Server className="w-4 h-4 text-emerald-400 shrink-0" />
                DATA VAULT
              </span>
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse shrink-0" />
            </div>

            {/* Dual High-Density Server Racks with Blinking LEDs */}
            <div className="flex gap-2 justify-center py-1">
              <div className="flex-1 bg-[#03060c] rounded-lg border border-slate-700/80 p-1.5 flex flex-col justify-between h-20">
                {[...Array(4)].map((_, i) => (
                  <div key={i} className="h-3 bg-slate-900 rounded flex items-center justify-between px-1.5 border border-slate-800">
                    <div className="flex gap-1">
                      <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" style={{ animationDelay: `${i * 0.15}s` }} />
                      <div className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" style={{ animationDelay: `${i * 0.25}s` }} />
                    </div>
                    <span className="text-[7px] font-mono text-slate-400 font-bold">RACK-{i + 1}</span>
                  </div>
                ))}
              </div>

              <div className="flex-1 bg-[#03060c] rounded-lg border border-slate-700/80 p-1.5 flex flex-col justify-between h-20">
                {[...Array(4)].map((_, i) => (
                  <div key={i} className="h-3 bg-slate-900 rounded flex items-center justify-between px-1.5 border border-slate-800">
                    <div className="flex gap-1">
                      <div className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse" style={{ animationDelay: `${i * 0.2}s` }} />
                      <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" style={{ animationDelay: `${i * 0.3}s` }} />
                    </div>
                    <span className="text-[7px] font-mono text-slate-400 font-bold">SIEM-{i + 1}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-black/60 border border-slate-800 rounded-lg p-1.5 text-center text-xs font-mono text-emerald-400 font-bold">
              Ingest Pipeline: ONLINE
            </div>
          </div>

          {/* ZONE 5: CENTRAL OPERATIONS BULLPEN (Center Arena) */}
          <div
            className="absolute rounded-2xl border border-cyan-500/30 bg-[#080d1a]/95 backdrop-blur-md p-4 flex flex-col justify-between shadow-2xl"
            style={{ left: '25%', top: '2.5%', width: '50%', height: '95%' }}
          >
            {/* Bullpen Top Header */}
            <div className="w-full flex justify-between items-center pb-2.5 border-b border-slate-800/80 z-10">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-xs md:text-sm font-mono font-bold uppercase tracking-wider text-slate-100">
                  CENTRAL OPERATIONS BULLPEN
                </span>
              </div>
              <div className="flex items-center gap-4 text-xs font-mono text-slate-300">
                <span>INGEST: <strong className="text-cyan-400 font-bold">{epsRate.toLocaleString()} EPS</strong></span>
                <span>STATUS: <strong className={defcon <= 2 ? 'text-amber-400' : 'text-emerald-400'}>OPTIMAL</strong></span>
              </div>
            </div>

            {/* Spacer for War Table */}
            <div className="flex-1" />

            {/* Bullpen Bottom Status */}
            <div className="w-full flex justify-between items-center pt-2 border-t border-slate-800/80 text-xs font-mono text-slate-400 z-10">
              <span>AUTONOMOUS RESPONSE: <strong className="text-cyan-400 font-bold">ACTIVE</strong></span>
              <span>ZERO TRUST POSTURE: <strong className="text-emerald-400 font-bold">ENFORCED</strong></span>
            </div>
          </div>

          {/* CENTERPIECE: Holographic Global Threat Radar War Table */}
          <div
            className="absolute z-20 pointer-events-none"
            style={{
              left: '50%',
              top: '48%',
              transform: 'translate(-50%, -50%)'
            }}
          >
            <div className="relative w-64 h-64 md:w-72 md:h-72 rounded-full border-2 border-cyan-500/40 bg-[#040711]/90 backdrop-blur-md shadow-[0_0_40px_rgba(6,182,212,0.2)] flex flex-col items-center justify-center p-4">
              {/* Concentric Radar Rings */}
              <div className="absolute inset-4 rounded-full border border-cyan-500/20 pointer-events-none" />
              <div className="absolute inset-10 rounded-full border border-cyan-500/20 pointer-events-none" />
              <div className="absolute inset-16 rounded-full border border-cyan-500/15 pointer-events-none" />

              {/* Rotating Radar Sweep Blade */}
              <div className="absolute inset-4 rounded-full overflow-hidden pointer-events-none">
                <div
                  className="w-full h-full rounded-full border-t-2 border-cyan-400/80 animate-spin"
                  style={{
                    background: 'conic-gradient(from 0deg, rgba(6,182,212,0.25) 0deg, transparent 60deg, transparent 360deg)',
                    animationDuration: '3.5s'
                  }}
                />
              </div>

              {/* Threat Blips */}
              <div className="absolute top-1/4 left-1/3 w-2 h-2 rounded-full bg-red-400 animate-ping" />
              <div className="absolute bottom-1/3 right-1/4 w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
              <div className="absolute top-1/3 right-1/3 w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />

              {/* Center Telemetry Readout */}
              <div className="z-10 flex flex-col items-center text-center bg-[#02050c]/90 px-3.5 py-2.5 rounded-xl border border-cyan-500/50 shadow-xl">
                <div className="flex items-center gap-1.5 text-xs font-mono font-bold uppercase tracking-wider text-cyan-300">
                  <Eye className="w-3.5 h-3.5 text-cyan-400" />
                  <span>THREAT RADAR</span>
                </div>
                <div className="text-base font-mono font-bold text-white mt-0.5">
                  {epsRate.toLocaleString()} <span className="text-xs text-cyan-400 font-normal">EPS</span>
                </div>
                <div className="text-[10px] font-mono text-emerald-400 font-semibold mt-0.5 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span>SHIELD: 99.98%</span>
                </div>
              </div>
            </div>
          </div>

          {/* ALL 7 WORKSTATION PODS (Positioned mathematically at exact deskPos) */}
          {Object.keys(dossiers).map((key) => {
            const dossier = dossiers[key];
            const agent = agents[key];
            const isAtDesk = agent && Math.abs(agent.x - dossier.deskPos.x) < 2 && Math.abs(agent.y - dossier.deskPos.y) < 2;

            return (
              <WorkstationPod
                key={`desk-${key}`}
                x={dossier.deskPos.x}
                y={dossier.deskPos.y}
                stationName={dossier.role}
                accentColor={dossier.accentHex}
                isOccupied={isAtDesk}
                screenGlow={dossier.accentHex}
              />
            );
          })}

          {/* ROAMING HUMANOID AGENT ACTORS LAYER */}
          {Object.keys(dossiers).map((key) => {
            const dossier = dossiers[key];
            const agent = agents[key];
            if (!agent) return null;

            const isSpeaking = activeSpeakingAgent === key;
            const isSelected = activeTerminal === key;
            const isHovered = hoveredAgent === key;
            const showThought = isSpeaking || isSelected || isHovered;

            return (
              <div
                key={`agent-${key}`}
                className="absolute z-30 cursor-pointer group transition-all duration-75 ease-linear pointer-events-auto flex flex-col items-center"
                style={{
                  left: `${agent.x}%`,
                  top: `${agent.y}%`,
                  transform: 'translate(-50%, -75%)'
                }}
                onMouseEnter={() => setHoveredAgent(key)}
                onMouseLeave={() => setHoveredAgent(curr => curr === key ? null : curr)}
                onClick={() => {
                  playSoundEffect('click', soundEnabled);
                  setActiveTerminal(key);
                  setTerminalHistory([
                    `> Approached ${dossier.name} (${dossier.title}).`,
                    `> Location: ${agent.locationName}. Status: ${agent.state}. Ready for directives.`
                  ]);
                }}
                onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); }}
                onDrop={(e) => handleDropOnAgent(e, key)}
              >
                {/* Speech / Thought Bubble (Only for active speaker, hovered agent, or selected terminal) */}
                {showThought && (
                  <div className="absolute -top-16 left-1/2 -translate-x-1/2 min-w-[180px] max-w-[260px] bg-slate-950 border border-cyan-400 p-2.5 rounded-xl shadow-2xl z-50 pointer-events-none transition-all duration-200 animate-in fade-in zoom-in-95">
                    <div className="flex items-center justify-between text-[11px] font-mono font-bold pb-1 border-b border-slate-800" style={{ color: dossier.accentHex }}>
                      <span>{dossier.name}</span>
                      <span className="text-[9px] text-slate-400 font-normal">{agent.locationName}</span>
                    </div>
                    <p className="text-xs text-white font-sans leading-tight mt-1 font-medium">
                      "{agent.activeThought}"
                    </p>
                    <div className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-2.5 h-2.5 bg-slate-950 border-b border-r border-cyan-400 rotate-45" />
                  </div>
                )}

                {/* Single Primary Identity Badge (Always Visible, Sharp, Crisp & 100% Readable!) */}
                <div
                  className={`mb-1.5 px-3 py-1 rounded-full shadow-xl border backdrop-blur-md flex items-center gap-1.5 transition-all ${
                    isSelected
                      ? 'border-cyan-400 bg-cyan-950/95 ring-2 ring-cyan-400/50 -translate-y-1'
                      : 'border-slate-700/80 bg-slate-950/90 group-hover:border-slate-400'
                  }`}
                >
                  <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: dossier.accentHex }} />
                  <span className="font-mono font-bold text-xs text-white tracking-wide whitespace-nowrap">
                    {dossier.name}
                  </span>
                  <span className="font-mono text-[10px] font-semibold text-slate-400 whitespace-nowrap">
                    • {dossier.role}
                  </span>
                  {agent.state === 'WORKING' && <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-ping ml-1" />}
                </div>

                {/* Full Human Figure with Modern Outfits */}
                <FullBodyHumanFigure
                  dossier={dossier}
                  state={agent.state}
                  activity={agent.activity}
                  isMoving={agent.isMoving}
                  facing={agent.facing}
                  hasCoffee={coffeeActive}
                />
              </div>
            );
          })}
        </div>
      </main>
    </div>

      {/* Bottom Live Ambient Chatter Log Bar */}
      <div className="h-9 border-t border-slate-800 bg-[#070b13] px-6 flex items-center justify-between shrink-0 text-xs font-mono z-20">
        <div className="flex items-center gap-2 overflow-hidden flex-1 mr-4">
          <span className="text-[9px] font-bold text-cyan-400 uppercase tracking-widest shrink-0 flex items-center gap-1">
            <Radio className="w-3 h-3" /> COMM CHATTER:
          </span>
          {chatterLogs[0] && (
            <div className="flex items-center gap-2 truncate text-slate-300">
              <span className="font-bold text-[9px]" style={{ color: chatterLogs[0].color }}>
                [{chatterLogs[0].agent}]
              </span>
              <span className="truncate italic">"{chatterLogs[0].text}"</span>
              <span className="text-slate-500 text-[9px] shrink-0">({chatterLogs[0].time})</span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-4 text-[9px] text-slate-400 shrink-0">
          <span>THREATS BLOCKED: <strong className="text-emerald-400">{dbStats.incidents}</strong></span>
          <span>MALICIOUS IPS: <strong className="text-red-400">{dbStats.maliciousIps}</strong></span>
        </div>
      </div>

      {/* Infrastructure Data Lake Modal */}
      {serverModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm" onClick={() => setServerModal(false)}>
          <div className="bg-[#0f1422] border border-slate-700 p-6 rounded-xl max-w-md w-full shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-5 pb-3 border-b border-slate-800">
              <h3 className="text-slate-100 font-mono font-bold text-base flex items-center gap-2">
                <Database className="w-5 h-5 text-cyan-400" /> Facility Data Vault Telemetry
              </h3>
              <button onClick={() => setServerModal(false)} className="text-slate-400 hover:text-white rounded-full w-7 h-7 flex items-center justify-center bg-slate-800 transition-colors">&times;</button>
            </div>

            <div className="space-y-3 text-xs font-mono">
              <div className="bg-emerald-950/20 p-3.5 rounded-lg border border-emerald-900/50">
                <div className="text-emerald-400 font-bold mb-2 pb-1 border-b border-emerald-900/40 flex items-center gap-1.5">
                  <Server className="w-4 h-4" /> POSTGRES & REDIS DATA LAKE
                </div>
                <div className="flex justify-between py-1 text-slate-300">
                  <span>Connection Status:</span>
                  <span className="text-emerald-400 font-bold">ONLINE (1.2ms)</span>
                </div>
                <div className="flex justify-between py-1 text-slate-300">
                  <span>Logged Incidents Today:</span>
                  <span className="text-white font-bold">{dbStats.incidents}</span>
                </div>
                <div className="flex justify-between py-1 text-slate-300">
                  <span>Unique Malicious Indicators:</span>
                  <span className="text-red-400 font-bold">{dbStats.maliciousIps}</span>
                </div>
              </div>

              <div className="bg-cyan-950/20 p-3.5 rounded-lg border border-cyan-900/50">
                <div className="text-cyan-400 font-bold mb-2 pb-1 border-b border-cyan-900/40 flex items-center gap-1.5">
                  <Activity className="w-4 h-4" /> INGRESS PIPELINE
                </div>
                <div className="flex justify-between py-1 text-slate-300">
                  <span>Live EPS Rate:</span>
                  <span className="text-cyan-400 font-bold">{epsRate.toLocaleString()} EPS</span>
                </div>
                <div className="flex justify-between py-1 text-slate-300">
                  <span>Threat Level Index:</span>
                  <span className={`font-bold ${dbStats.threatScore > 50 ? 'text-red-400' : 'text-emerald-400'}`}>
                    {dbStats.threatScore} / 100
                  </span>
                </div>
                <div className="flex justify-between py-1 text-slate-300">
                  <span>Human Analysts:</span>
                  <span className="text-white">7 Active Specialists</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* EDR Fleet Endpoints Modal */}
      {edrModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm" onClick={() => setEdrModal(false)}>
          <div className="bg-[#0f1422] border border-slate-700 p-6 rounded-xl max-w-2xl w-full shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-5 pb-3 border-b border-slate-800">
              <h3 className="text-slate-100 font-mono font-bold text-base flex items-center gap-2">
                <Users className="w-5 h-5 text-cyan-400" /> EDR Global Agent Fleet
              </h3>
              <button onClick={() => setEdrModal(false)} className="text-slate-400 hover:text-white rounded-full w-7 h-7 flex items-center justify-center bg-slate-800 transition-colors">&times;</button>
            </div>

            <div className="overflow-x-auto max-h-72">
              <table className="w-full text-left text-xs font-mono text-slate-400 border-collapse">
                <thead className="bg-[#080c14] text-slate-300 border-b border-slate-800 sticky top-0">
                  <tr>
                    <th className="p-2.5">Hostname</th>
                    <th className="p-2.5">IP Address</th>
                    <th className="p-2.5">Operating System</th>
                    <th className="p-2.5">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {edrAgentsList.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="p-6 text-center text-slate-500">
                        No agent endpoints detected in current network segment.
                      </td>
                    </tr>
                  ) : (
                    edrAgentsList.map((agent: { id: string; hostname: string; ip: string; os: string; status: string }) => (
                      <tr key={agent.id} className="border-b border-slate-800/60 hover:bg-slate-800/30">
                        <td className="p-2.5 text-slate-200 font-bold">{agent.hostname}</td>
                        <td className="p-2.5 text-cyan-400">{agent.ip}</td>
                        <td className="p-2.5">{agent.os}</td>
                        <td className="p-2.5">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            agent.status === 'Online'
                              ? 'bg-emerald-950/80 text-emerald-400 border border-emerald-800/60'
                              : 'bg-red-950/80 text-red-400 border border-red-800/60 animate-pulse'
                          }`}>
                            {agent.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Cyberpunk Agent Terminal Drawer */}
      <div
        className={`fixed top-0 right-0 h-full w-96 bg-[#0a0e18] border-l border-slate-800 shadow-2xl z-50 transform transition-transform duration-300 flex flex-col ${
          activeTerminal ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="p-4 border-b border-slate-800 bg-[#070b13] flex justify-between items-center">
          <div className="flex items-center gap-2">
            <Terminal className="w-4 h-4 text-cyan-400" />
            <span className="font-mono font-bold text-xs uppercase tracking-wider text-slate-200">
              {activeTerminal ? dossiers[activeTerminal]?.title : 'Direct Comm Deck'}
            </span>
          </div>
          <button
            onClick={() => setActiveTerminal(null)}
            className="text-slate-400 hover:text-white rounded-full w-6 h-6 flex items-center justify-center bg-slate-800 transition-colors"
          >
            &times;
          </button>
        </div>

        <div className="flex-1 p-4 overflow-y-auto space-y-4 font-mono text-xs">
          {activeTerminal && (
            <div className="bg-[#04070e] border border-slate-800 rounded-lg p-3 space-y-2">
              <div className="flex justify-between items-center pb-2 border-b border-slate-800">
                <span className="font-bold text-slate-300">{dossiers[activeTerminal].name}</span>
                <span className={`px-2 py-0.5 rounded text-[9px] font-bold ${
                  agents[activeTerminal]?.state === 'WORKING'
                    ? 'bg-cyan-950 text-cyan-400 animate-pulse'
                    : 'bg-slate-800 text-slate-300'
                }`}>
                  {agents[activeTerminal]?.state}
                </span>
              </div>
              <p className="text-slate-400 text-[11px] leading-relaxed">
                <strong className="text-slate-300">Specialty:</strong> {dossiers[activeTerminal].specialty}
              </p>
              <p className="text-slate-400 text-[11px]">
                <strong className="text-slate-300">Location:</strong> {agents[activeTerminal]?.locationName}
              </p>
            </div>
          )}
          {/* Active Chain of Thought / Task Steps */}
          {activeTerminal && tasks[activeTerminal] && tasks[activeTerminal].length > 0 && (
            <div className="bg-[#04070e] border border-cyan-950/60 rounded-lg p-3 space-y-2">
              <span className="text-[9px] text-cyan-400 font-bold uppercase tracking-wider flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-ping" />
                Active Playbook Steps:
              </span>
              <div className="space-y-1.5">
                {tasks[activeTerminal].map((task, idx) => (
                  <div key={idx} className="flex items-center gap-2 text-[10px]">
                    {task.status === 'done' ? (
                      <span className="text-emerald-400 font-bold">✓</span>
                    ) : (
                      <span className="w-2 h-2 rounded-full border border-cyan-400 border-t-transparent animate-spin inline-block" />
                    )}
                    <span className={task.status === 'done' ? 'text-slate-400 line-through' : 'text-slate-200'}>
                      {task.step}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTerminal && (
            <div className="space-y-1.5">
              <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Automated Directives:</span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => setTerminalInput('Investigate anomalous process activity')}
                  className="p-2 rounded bg-slate-900 border border-slate-800 hover:border-cyan-600 text-[10px] text-left text-slate-300 transition-all"
                >
                  ⚡ Anomaly Check
                </button>
                <button
                  onClick={() => setTerminalInput('Cross-reference Shodan telemetry')}
                  className="p-2 rounded bg-slate-900 border border-slate-800 hover:border-cyan-600 text-[10px] text-left text-slate-300 transition-all"
                >
                  🔍 OSINT Lookup
                </button>
                <button
                  onClick={() => setTerminalInput('Scan active memory dump for strings')}
                  className="p-2 rounded bg-slate-900 border border-slate-800 hover:border-cyan-600 text-[10px] text-left text-slate-300 transition-all"
                >
                  🔬 Memory Dissect
                </button>
                <button
                  onClick={() => setTerminalInput('Generate SOC incident briefing')}
                  className="p-2 rounded bg-slate-900 border border-slate-800 hover:border-cyan-600 text-[10px] text-left text-slate-300 transition-all"
                >
                  📋 Briefing
                </button>
              </div>
            </div>
          )}

          {/* Terminal Console Output */}
          <div className="bg-[#04070e] border border-slate-800 rounded p-3 text-[11px] space-y-1 min-h-[140px] text-slate-300">
            {terminalHistory.map((line, idx) => (
              <p key={idx} className={line.startsWith('$') ? 'text-cyan-400 font-bold' : line.startsWith('>') ? 'text-emerald-400' : 'text-slate-400'}>
                {line}
              </p>
            ))}
          </div>
        </div>

        {/* Input Form */}
        <form onSubmit={handleTerminalSubmit} className="p-3 bg-[#070b13] border-t border-slate-800 flex gap-2">
          <input
            type="text"
            value={terminalInput}
            onChange={e => setTerminalInput(e.target.value)}
            placeholder="Instruct specialist..."
            className="flex-1 bg-black border border-slate-700 rounded px-3 py-2 text-xs font-mono text-slate-200 focus:outline-none focus:border-cyan-400 placeholder:text-slate-600"
          />
          <button
            type="submit"
            className="bg-cyan-600 hover:bg-cyan-500 text-black font-bold rounded px-3 flex items-center justify-center transition-colors"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
