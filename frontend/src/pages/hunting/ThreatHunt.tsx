import { useState, useEffect } from 'react';
import { Terminal, Search, Clock, Download, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import api from '@/services/api';

interface HuntEvent {
  timestamp: string;
  ip: string;
  port: number;
  raw: string;
}

export default function ThreatHunt() {
  const [query, setQuery] = useState('index=honeypot action=blocked');
  const [results, setResults] = useState<HuntEvent[]>([]);
  const [loading, setLoading] = useState(false);
  const [scanned, setScanned] = useState(0);

  useEffect(() => {
    handleHunt('index=honeypot action=blocked');
  }, []);

  const handleHunt = async (overrideQuery?: string) => {
    const q = overrideQuery !== undefined ? overrideQuery : query;
    setLoading(true);
    try {
      const res = await api.post('/hunt', { query: q });
      setResults(res.data.events || []);
      setScanned(res.data.count || 0);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleChipClick = (chipQuery: string) => {
    setQuery(chipQuery);
    handleHunt(chipQuery);
  };

  const handleExportCsv = () => {
    if (results.length === 0) return;
    const headers = ["Timestamp", "Source IP", "Destination Port", "Raw Event Details"];
    const rows = results.map(r => [
      r.timestamp,
      r.ip,
      r.port,
      `"${r.raw.replace(/"/g, '""')}"`
    ]);
    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `heimdall_threat_hunt_${new Date().toISOString().slice(0,10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };
  
  return (
    <div className="space-y-6 max-w-[1600px] mx-auto h-[calc(100vh-8rem)] flex flex-col">
      <div className="flex justify-between items-center shrink-0">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-foreground flex items-center gap-2 uppercase font-code">
            <Terminal className="h-8 w-8 text-primary" /> Threat Hunting
          </h2>
          <p className="text-muted-foreground mt-2 text-sm">
            Execute HQL (Heimdall Query Language) to search real telemetry across honeypots and fleet sensors.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="font-code text-xs uppercase rounded-none" onClick={() => handleHunt()}><Clock className="w-3 h-3 mr-2"/> Refresh Telemetry</Button>
        </div>
      </div>

      <div className="glass-panel border border-border flex flex-col flex-1 overflow-hidden">
        {/* Search Bar Area */}
        <div className="p-4 border-b border-border bg-secondary/10 flex gap-4 items-start">
          <div className="flex-1 space-y-2">
            <div className="flex bg-background border border-border/50 items-center px-3 py-2 focus-within:border-primary transition-colors">
              <Search className="w-4 h-4 text-muted-foreground mr-3" />
              <input 
                type="text" 
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleHunt()}
                className="bg-transparent border-none outline-none flex-1 font-code text-sm text-foreground"
                placeholder="Search index=honeypot, src_ip=..., port=22, severity=critical..."
              />
            </div>
            <div className="flex gap-4 text-xs font-code text-muted-foreground pl-1">
              <span className="text-primary hover:underline cursor-pointer" onClick={() => handleChipClick('index=honeypot')}>index=honeypot</span>
              <span className="hover:underline cursor-pointer text-cyan-400" onClick={() => handleChipClick('index=edr')}>index=edr</span>
              <span className="hover:underline cursor-pointer text-amber-400" onClick={() => handleChipClick('index=canary')}>index=canary</span>
              <span className="hover:underline cursor-pointer text-red-400" onClick={() => handleChipClick('severity=critical')}>severity=critical</span>
              <span className="hover:underline cursor-pointer" onClick={() => handleChipClick('port=22')}>port=22</span>
            </div>
          </div>
          <Button 
            className="h-[42px] px-8 font-code uppercase tracking-widest rounded-none"
            onClick={() => handleHunt()}
            disabled={loading}
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Hunt'}
          </Button>
        </div>

        {/* Results Area */}
        <div className="flex-1 bg-[#0a0a0a] overflow-hidden flex flex-col relative">
          <div className="h-12 border-b border-white/10 flex items-center justify-between px-4 text-xs font-code text-gray-400 shrink-0 bg-black/40">
            <div className="flex items-center gap-4">
              <span>Results: <strong className="text-white">{results.length} events</strong></span>
              <span>Scanned: <strong className="text-white">{scanned} DB Rows</strong></span>
            </div>
            <div className="flex gap-4">
              <span 
                className="flex items-center gap-1 cursor-pointer hover:text-white transition-colors"
                onClick={handleExportCsv}
              >
                <Download className="w-3 h-3"/> Export CSV
              </span>
            </div>
          </div>
          
          <div className="flex-1 overflow-y-auto p-4 space-y-1">
            {results.length === 0 && !loading && (
              <div className="text-muted-foreground font-code text-xs">No results found. Try running a query.</div>
            )}
            {results.map((r, i) => (
              <div key={i} className="font-code text-xs text-gray-300 hover:bg-white/5 py-1 px-2 rounded flex gap-4">
                <span className="text-emerald-400 shrink-0">{new Date(r.timestamp).toISOString().replace('T', ' ').substring(0, 19)}</span>
                <span className="text-blue-400 shrink-0">{r.ip}</span>
                <span className="text-orange-400 shrink-0">DEST_PORT: {r.port}</span>
                <span className="text-gray-500 break-all">
                  {r.raw}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
