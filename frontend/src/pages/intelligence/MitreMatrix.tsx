import { useMitreMatrix } from '@/hooks/useIntel';
import { Loader2, ShieldAlert, Crosshair, ShieldCheck, Binary } from 'lucide-react';
import type { MitreTactic, MitreTechnique } from '@/hooks/useIntel';

export default function MitreMatrix() {
  const { data: matrix, isLoading, isError } = useMitreMatrix();

  const totalTactics = matrix?.length || 0;
  const totalTechniques = matrix?.reduce((acc, t) => acc + (t.techniques?.length || 0), 0) || 0;
  const activeTechniques = matrix?.reduce((acc, t) => acc + (t.techniques?.filter(tech => tech.active).length || 0), 0) || 0;

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 border-b border-border/60 pb-5">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[10px] font-code font-bold uppercase tracking-widest text-primary px-1.5 py-0.5 bg-primary/10 border border-primary/20 rounded">
              SECTOR 02 // INTEL
            </span>
            <span className="text-[11px] font-code text-muted-foreground uppercase tracking-widest">
              MITRE ATT&CK MATRIX v14.1
            </span>
          </div>
          <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight font-heading text-foreground uppercase">
            Adversary TTP Matrix
          </h2>
          <p className="text-muted-foreground text-xs font-mono mt-1">
            Real-time correlation of enterprise telemetry against mapped MITRE tactics and active adversary techniques.
          </p>
        </div>

        {/* Telemetry Chips */}
        <div className="flex items-center gap-3">
          <div className="tactical-corner glass-panel px-3.5 py-2 flex items-center gap-3 border-border/80">
            <div>
              <div className="text-[9px] font-code uppercase tracking-widest text-muted-foreground">Tactics</div>
              <div className="text-base font-bold font-code text-foreground">{totalTactics}</div>
            </div>
            <Binary className="w-4 h-4 text-muted-foreground/60" />
          </div>

          <div className="tactical-corner glass-panel px-3.5 py-2 flex items-center gap-3 border-border/80">
            <div>
              <div className="text-[9px] font-code uppercase tracking-widest text-muted-foreground">Monitored</div>
              <div className="text-base font-bold font-code text-foreground">{totalTechniques}</div>
            </div>
            <ShieldCheck className="w-4 h-4 text-muted-foreground/60" />
          </div>

          <div className="tactical-corner glass-panel px-3.5 py-2 flex items-center gap-3 border-red-500/30">
            <div>
              <div className="text-[9px] font-code uppercase tracking-widest text-red-500/80">Active Detections</div>
              <div className="text-base font-bold font-code text-red-600 dark:text-red-400">{activeTechniques}</div>
            </div>
            <Crosshair className="w-4 h-4 text-red-500/80" />
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="flex h-72 items-center justify-center tactical-corner glass-panel border border-border/80">
          <div className="text-center space-y-3">
            <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto" />
            <p className="font-code text-xs uppercase tracking-widest text-muted-foreground">Synthesizing ATT&CK Matrix Grid...</p>
          </div>
        </div>
      ) : isError ? (
        <div className="flex h-72 flex-col items-center justify-center text-destructive tactical-corner glass-panel border border-red-500/30">
          <ShieldAlert className="h-8 w-8 mb-2" />
          <p className="font-code text-xs uppercase tracking-wider">Failed to load MITRE ATT&CK Matrix data stream.</p>
        </div>
      ) : !matrix || matrix.length === 0 ? (
        <div className="flex h-72 items-center justify-center text-muted-foreground tactical-corner glass-panel border border-border/80 font-code text-xs">
          NO TTP MATRIX DATA CURRENTLY INDEXED.
        </div>
      ) : (
        <div className="overflow-x-auto pb-6 scrollbar-thin">
          <div className="flex gap-4 min-w-max">
            {matrix.map((tactic: MitreTactic, idx: number) => {
              const activeCount = tactic.techniques.filter(t => t.active).length;
              return (
                <div key={tactic.id} className="w-[290px] flex-shrink-0 flex flex-col gap-3">
                  {/* Tactic Column Header */}
                  <div className="tactical-corner glass-panel p-3 border-b-2 border-primary/80 bg-secondary/30 dark:bg-secondary/15">
                    <div className="flex items-center justify-between">
                      <span className="font-code text-[10px] uppercase tracking-widest text-primary font-bold">
                        // TACTIC {String(idx + 1).padStart(2, '0')}
                      </span>
                      {activeCount > 0 && (
                        <span className="px-1.5 py-0.2 rounded font-code text-[10px] font-bold bg-red-500/15 text-red-600 dark:text-red-400 border border-red-500/30">
                          {activeCount} ACTIVE
                        </span>
                      )}
                    </div>
                    <h3 className="font-bold text-foreground text-xs uppercase tracking-wider mt-1 font-heading truncate" title={tactic.name}>
                      {tactic.name}
                    </h3>
                    <p className="text-[10px] font-code text-muted-foreground mt-0.5">{tactic.id}</p>
                  </div>
                  
                  {/* Techniques Stack */}
                  <div className="flex flex-col gap-2">
                    {tactic.techniques.map((tech: MitreTechnique) => (
                      <div 
                        key={tech.id} 
                        className={`
                          p-3 rounded-none border text-xs transition-all relative overflow-hidden
                          ${tech.active 
                            ? 'border-red-500/40 bg-red-500/10 dark:bg-red-950/25 border-l-4 border-l-red-600 dark:border-l-red-500' 
                            : 'border-border/60 bg-white/60 dark:bg-[#0b0f19]/60 hover:bg-secondary/30 hover:border-border'}
                        `}
                      >
                        <div className="flex justify-between items-start gap-2">
                          <span className={`font-medium ${tech.active ? 'text-red-700 dark:text-red-300 font-semibold' : 'text-foreground'}`}>
                            {tech.name}
                          </span>
                          {tech.active && (
                            <span className="p-0.5 rounded bg-red-500/20 text-red-600 dark:text-red-400 shrink-0">
                              <Crosshair className="h-3.5 w-3.5" />
                            </span>
                          )}
                        </div>
                        <div className="flex items-center justify-between mt-2 pt-1.5 border-t border-border/30">
                          <span className="font-code text-[10px] text-muted-foreground">{tech.id}</span>
                          {tech.active ? (
                            <span className="font-code text-[9px] uppercase tracking-wider text-red-600 dark:text-red-400 font-bold">
                              DETECTED
                            </span>
                          ) : (
                            <span className="font-code text-[9px] uppercase tracking-wider text-muted-foreground/50">
                              PASSIVE
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

