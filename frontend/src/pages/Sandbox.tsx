import React, { useEffect, useRef, useState } from 'react';
import { Terminal } from 'xterm';
import { FitAddon } from 'xterm-addon-fit';
import 'xterm/css/xterm.css';
import { io, Socket } from 'socket.io-client';
import { Shield, Terminal as TerminalIcon, Play, Square, AlertTriangle, Globe } from 'lucide-react';
import { Button } from '@/components/ui/button';

const Sandbox: React.FC = () => {
  const terminalRef = useRef<HTMLDivElement>(null);
  const xtermRef = useRef<Terminal | null>(null);
  const fitAddonRef = useRef<FitAddon | null>(null);
  const socketRef = useRef<Socket | null>(null);

  const [ip, setIp] = useState('scanme.nmap.org');
  const [port, setPort] = useState('22');
  const [mode, setMode] = useState<'raw'|'ssh'>('raw');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [useVpn, setUseVpn] = useState(false);
  const [isConnected, setIsConnected] = useState(false);

  const modeRef = useRef(mode);
  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  useEffect(() => {
    // Initialize xterm.js
    const term = new Terminal({
      cursorBlink: true,
      theme: {
        background: '#050811',
        foreground: '#e2e8f0',
        cursor: '#38bdf8',
        selectionBackground: '#1e293b',
      },
      fontFamily: '"JetBrains Mono", monospace',
      fontSize: 13,
      lineHeight: 1.4,
    });
    const fitAddon = new FitAddon();
    term.loadAddon(fitAddon);

    if (terminalRef.current) {
      term.open(terminalRef.current);
      fitAddon.fit();
    }

    term.writeln('\x1b[1;36m[HEIMDALL AIR-GAPPED ISOLATION CONSOLE v3.2]\x1b[0m');
    term.writeln('\x1b[90m// Proxy route: 127.0.0.1:5000 -> Isolated Tunnel Gateway\x1b[0m');
    term.writeln('Configure target host and port to initiate secure proxy uplink.');
    term.writeln('');

    xtermRef.current = term;
    fitAddonRef.current = fitAddon;

    // Handle user typing centrally
    const onDataDisposable = term.onData((data) => {
      if (socketRef.current?.connected) {
        const currentMode = modeRef.current;
        const payload = currentMode === 'raw' && data === '\r' ? '\r\n' : data;
        socketRef.current.emit('sandbox_input', { data: payload });
        
        // Local echo so the user can see what they are typing in raw sockets.
        // SSH servers natively echo characters through the PTY, so we disable local echo for SSH mode.
        if (currentMode === 'raw') {
          if (data === '\r') {
            term.write('\r\n');
          } else if (data === '\u007f') { // Backspace
            term.write('\b \b');
          } else {
            term.write(data);
          }
        }
      }
    });

    const handleResize = () => fitAddon.fit();
    window.addEventListener('resize', handleResize);

    const termNode = terminalRef.current;
    const sockNode = socketRef.current;

    return () => {
      onDataDisposable.dispose();
      window.removeEventListener('resize', handleResize);
      term.dispose();
      if (termNode) {
        termNode.innerHTML = '';
      }
      if (sockNode) {
        sockNode.disconnect();
      }
    };
  }, []);

  const handleConnect = () => {
    if (isConnected && socketRef.current) {
      socketRef.current.disconnect();
      setIsConnected(false);
      xtermRef.current?.writeln('\r\n\x1b[1;31m[!] Tunnel disconnected by operator.\x1b[0m\r\n');
      return;
    }

    xtermRef.current?.focus();
    xtermRef.current?.writeln(`\r\n\x1b[1;33m[*] Routing sandboxed socket tunnel to ${ip}:${port}...\x1b[0m`);
    
    const backendUrl = (import.meta.env.VITE_API_BASE_URL || window.location.origin).replace(/\/api\/?$/, '');
    const socket = io(backendUrl, {
      transports: ['websocket', 'polling']
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      setIsConnected(true);
      socket.emit('sandbox_connect', { ip, port: parseInt(port), use_vpn: useVpn, mode, username, password });
    });

    socket.on('sandbox_output', (data: { data: string }) => {
      // Write data from socket to terminal
      if (xtermRef.current) {
        // Fix newlines for xterm
        const formatted = data.data.replace(/\n/g, '\r\n');
        xtermRef.current.write(formatted);
      }
    });

    socket.on('disconnect', () => {
      setIsConnected(false);
      xtermRef.current?.writeln('\r\n\x1b[1;31m[-] Socket connection terminated.\x1b[0m\r\n');
    });
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto animate-in fade-in duration-300">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 border-b border-border/60 pb-5">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[10px] font-code font-bold uppercase tracking-widest text-primary px-1.5 py-0.5 bg-primary/10 border border-primary/20 rounded">
              SECTOR 06 // CONTAINMENT
            </span>
            <span className="text-[11px] font-code text-muted-foreground uppercase tracking-widest">
              ISOLATED NETWORK PROXY
            </span>
          </div>
          <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight font-heading text-foreground uppercase">
            Global Sandbox Tunnel
          </h2>
          <p className="text-muted-foreground text-xs font-mono mt-1">
            Safe sandboxed interaction with external targets. Host network is air-gapped via Heimdall container proxy.
          </p>
        </div>

        {/* Status Indicators */}
        <div className="flex items-center gap-3">
          <div className="tactical-corner glass-panel px-3.5 py-2 flex items-center gap-3 border-border/80">
            <div>
              <div className="text-[9px] font-code uppercase tracking-widest text-muted-foreground">Proxy Core</div>
              <div className="text-xs font-bold font-code text-emerald-600 dark:text-emerald-400">ISOLATION ACTIVE</div>
            </div>
            <Shield className="w-4 h-4 text-emerald-500/80" />
          </div>

          <div className="tactical-corner glass-panel px-3.5 py-2 flex items-center gap-3 border-border/80">
            <div>
              <div className="text-[9px] font-code uppercase tracking-widest text-muted-foreground">Tunnel State</div>
              <div className={`text-xs font-bold font-code ${isConnected ? 'text-primary' : 'text-muted-foreground'}`}>
                {isConnected ? 'LIVE UPLINK' : 'DISCONNECTED'}
              </div>
            </div>
            <Globe className="w-4 h-4 text-muted-foreground/60" />
          </div>
        </div>
      </div>

      {/* Control Surface */}
      <div className="tactical-corner glass-panel p-5 border border-border/80 space-y-4">
        <div className="flex flex-wrap items-end gap-4">
          <div className="flex-1 min-w-[240px]">
            <label className="block text-[10px] font-code uppercase tracking-widest text-muted-foreground mb-1.5 font-semibold">
              Target IP / Hostname
            </label>
            <input 
              type="text" 
              value={ip}
              onChange={(e) => setIp(e.target.value)}
              className="w-full bg-secondary/30 dark:bg-secondary/15 border border-border/80 px-3 py-2 text-foreground font-mono text-xs focus:outline-none focus:border-primary/80"
              placeholder="e.g. scanme.nmap.org"
            />
          </div>

          <div className="w-28">
            <label className="block text-[10px] font-code uppercase tracking-widest text-muted-foreground mb-1.5 font-semibold">
              Port
            </label>
            <input 
              type="number" 
              value={port}
              onChange={(e) => setPort(e.target.value)}
              className="w-full bg-secondary/30 dark:bg-secondary/15 border border-border/80 px-3 py-2 text-foreground font-mono text-xs focus:outline-none focus:border-primary/80"
              placeholder="22"
            />
          </div>

          <div className="w-36">
            <label className="block text-[10px] font-code uppercase tracking-widest text-muted-foreground mb-1.5 font-semibold">
              Protocol
            </label>
            <select 
              value={mode}
              onChange={(e) => setMode(e.target.value as 'raw'|'ssh')}
              className="w-full bg-secondary/30 dark:bg-secondary/15 border border-border/80 px-3 py-2 text-foreground font-mono text-xs focus:outline-none focus:border-primary/80"
            >
              <option value="raw" className="bg-background">Raw TCP</option>
              <option value="ssh" className="bg-background">SSH Client</option>
            </select>
          </div>

          <div className="flex items-center gap-2 pb-2 px-2">
            <label className="relative inline-flex items-center cursor-pointer">
              <input 
                type="checkbox" 
                checked={useVpn} 
                onChange={(e) => setUseVpn(e.target.checked)} 
                className="sr-only peer" 
              />
              <div className="w-9 h-5 bg-secondary border border-border peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-foreground/70 after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-primary peer-checked:after:bg-white" />
              <span className="ml-2 text-xs font-code uppercase tracking-wider text-muted-foreground font-semibold">
                VPN Node Hop
              </span>
            </label>
          </div>

          <div className="ml-auto">
            <Button
              onClick={handleConnect}
              className={`h-9 px-5 font-code text-xs uppercase tracking-wider ${
                isConnected 
                  ? 'border border-red-500/40 text-red-600 dark:text-red-400 bg-red-500/10 hover:bg-red-500/20' 
                  : 'cyber-button'
              }`}
            >
              {isConnected ? (
                <><Square className="h-3.5 w-3.5 mr-1.5 fill-current" /> Terminate Tunnel</>
              ) : (
                <><Play className="h-3.5 w-3.5 mr-1.5 fill-current" /> Initialize Uplink</>
              )}
            </Button>
          </div>
        </div>

        {/* SSH Credentials Accordion */}
        {mode === 'ssh' && (
          <div className="pt-3 border-t border-border/40 space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-code uppercase tracking-widest text-muted-foreground mb-1">
                  SSH Username
                </label>
                <input 
                  type="text" 
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full bg-secondary/30 dark:bg-secondary/15 border border-border/80 px-3 py-1.5 text-foreground font-mono text-xs focus:outline-none focus:border-primary/80"
                  placeholder="e.g. root or operator"
                />
              </div>
              <div>
                <label className="block text-[10px] font-code uppercase tracking-widest text-muted-foreground mb-1">
                  SSH Passphrase
                </label>
                <input 
                  type="password" 
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-secondary/30 dark:bg-secondary/15 border border-border/80 px-3 py-1.5 text-foreground font-mono text-xs focus:outline-none focus:border-primary/80"
                  placeholder="••••••••••••"
                />
              </div>
            </div>

            <div className="bg-amber-500/10 border border-amber-500/20 text-amber-700 dark:text-amber-300 px-3 py-2 text-[11px] font-mono flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <span>
                <strong>Warning:</strong> Host verification uses auto-add policy for sandbox ad-hoc connections. Target identity is uncertified.
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Terminal Viewport */}
      <div className="tactical-corner glass-panel overflow-hidden border border-border/80 flex flex-col shadow-lg">
        {/* Terminal Header Bar */}
        <div className="bg-secondary/40 dark:bg-black/60 px-4 py-2.5 border-b border-border/60 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <TerminalIcon className="h-4 w-4 text-primary" />
            <span className="text-xs font-code font-bold uppercase tracking-wider text-foreground">
              Air-Gapped PTY Terminal Session
            </span>
          </div>
          
          <div className="flex items-center gap-3">
            <span className="text-[10px] font-code text-muted-foreground">VT100 / XTERM</span>
            {isConnected ? (
              <span className="flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-code font-bold uppercase bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                TUNNEL ACTIVE
              </span>
            ) : (
              <span className="text-[10px] font-code uppercase tracking-wider text-muted-foreground/60">
                IDLE
              </span>
            )}
          </div>
        </div>

        {/* XTerm Screen Frame */}
        <div className="p-3 bg-[#050811] border-t border-black">
          <div ref={terminalRef} className="h-[480px] w-full" />
        </div>
      </div>
    </div>
  );
};

export default Sandbox;

