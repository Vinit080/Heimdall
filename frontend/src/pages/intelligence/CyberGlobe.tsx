import { useState, useEffect, useRef } from 'react';
import Globe from 'react-globe.gl';
import { Radio, Crosshair } from 'lucide-react';
import api from '@/services/api';

const COUNTRY_COORDS: Record<string, { lat: number; lng: number }> = {
  US: { lat: 37.0902, lng: -95.7129 },
  CN: { lat: 35.8617, lng: 104.1954 },
  RU: { lat: 61.5240, lng: 105.3188 },
  IR: { lat: 32.4279, lng: 53.6880 },
  KP: { lat: 40.3399, lng: 127.5101 },
  DE: { lat: 51.1657, lng: 10.4515 },
  BR: { lat: -14.2350, lng: -51.9253 },
  IN: { lat: 20.5937, lng: 78.9629 },
  GB: { lat: 55.3781, lng: -3.4360 },
  NL: { lat: 52.1326, lng: 5.2913 },
};

export default function CyberGlobe() {
  const globeEl = useRef<any>(null);
  const [arcsData, setArcsData] = useState<any[]>([]);

  useEffect(() => {
    if (globeEl.current) {
      (globeEl.current as any).controls().autoRotate = true;
      (globeEl.current as any).controls().autoRotateSpeed = 0.8;
    }

    // Load real telemetry events from backend on mount
    api.get('/honeypot/events').then((res) => {
      if (res.data && Array.isArray(res.data)) {
        const initialArcs = res.data.slice(0, 25).map((evt: any) => {
          const coords = COUNTRY_COORDS[evt.country] || {
            lat: (Math.random() - 0.5) * 140,
            lng: (Math.random() - 0.5) * 360,
          };
          return {
            startLat: coords.lat,
            startLng: coords.lng,
            endLat: 38.9072,
            endLng: -77.0369,
            color: evt.target_port === 22 || evt.target_port === 3389
              ? ['#ef4444', '#f59e0b']
              : ['#e11d48', '#3b82f6'],
          };
        });
        setArcsData(initialArcs);
      }
    }).catch((err) => {
      console.warn('Could not load initial threat events for globe:', err);
    });

    let socket: any;
    import('socket.io-client').then((io) => {
      const socketUrl = import.meta.env.VITE_SOCKET_URL || (import.meta.env.VITE_API_BASE_URL ? new URL(import.meta.env.VITE_API_BASE_URL).origin : window.location.origin);
      socket = io.default(socketUrl, { path: '/socket.io/' });
      
      socket.on('new_threat', (data: any) => {
        const coords = (data.country && COUNTRY_COORDS[data.country]) || {
          startLat: (Math.random() - 0.5) * 160,
          startLng: (Math.random() - 0.5) * 360,
        };
        const newArc = {
          startLat: coords.lat || (Math.random() - 0.5) * 160,
          startLng: coords.lng || (Math.random() - 0.5) * 360,
          endLat: 38.9072,
          endLng: -77.0369,
          color: ['#e11d48', '#3b82f6'],
        };
        setArcsData(prev => [...prev.slice(-30), newArc]);
      });
    });
    
    return () => {
      if (socket) socket.disconnect();
    };
  }, []);

  return (
    <div className="space-y-6 animate-in fade-in duration-500 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/80 pb-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Radio className="w-4 h-4 text-rose-500" />
            <span className="text-[10px] font-mono tracking-widest text-rose-500 font-bold uppercase">
              ORBITAL SURVEILLANCE // 3D GEO-SPATIAL
            </span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground uppercase font-code">
            CYBER WARFARE MAP
          </h2>
          <p className="text-muted-foreground mt-1 text-xs font-mono">
            Global real-time trajectory mapping of incoming hostile intrusions.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="telemetry-chip">
            <span className="text-muted-foreground">ROTATION:</span>
            <span className="text-foreground font-bold">0.8 RPM</span>
          </div>
          <div className="telemetry-chip">
            <span className="text-muted-foreground">RADAR:</span>
            <span className="text-emerald-500 font-bold">LOCKED</span>
          </div>
        </div>
      </div>

      <div className="glass-panel tactical-corner p-2 rounded-lg overflow-hidden relative bg-[#050811]">
        <div className="absolute top-4 left-4 z-10 flex items-center gap-2.5 bg-black/70 backdrop-blur-md px-3 py-1.5 rounded border border-white/10 font-mono text-xs">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-500"></span>
          </span>
          <span className="text-rose-400 font-bold tracking-wider">LIVE TELEMETRY INTERCEPT</span>
        </div>

        <div className="absolute bottom-4 right-4 z-10 hidden sm:flex items-center gap-3 bg-black/70 backdrop-blur-md px-3 py-1.5 rounded border border-white/10 font-mono text-[10px] text-slate-300">
          <Crosshair className="w-3.5 h-3.5 text-slate-400" />
          <span>TARGET: HQ (38.9072° N, 77.0369° W)</span>
        </div>

        <div className="w-full h-[580px]">
          <Globe
            ref={globeEl}
            globeImageUrl="//unpkg.com/three-globe/example/img/earth-dark.jpg"
            bumpImageUrl="//unpkg.com/three-globe/example/img/earth-topology.png"
            arcsData={arcsData}
            arcColor="color"
            arcDashLength={0.4}
            arcDashGap={0.15}
            arcDashInitialGap={() => Math.random()}
            arcDashAnimateTime={1800}
            arcStroke={1.2}
            backgroundColor="rgba(0,0,0,0)"
          />
        </div>
      </div>
    </div>
  );
}
