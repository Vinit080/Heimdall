import { useMitreMatrix } from '@/hooks/useIntel';
import { Loader2, ShieldAlert, Crosshair } from 'lucide-react';
import type { MitreTactic, MitreTechnique } from '@/hooks/useIntel';

export default function MitreMatrix() {
  const { data: matrix, isLoading, isError } = useMitreMatrix();

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div>
        <h2 className="text-3xl font-bold tracking-tight text-foreground flex items-center gap-2">
          MITRE ATT&CK Matrix
        </h2>
        <p className="text-muted-foreground mt-1">
          Tactics and Techniques actively monitored or detected in the network.
        </p>
      </div>

      {isLoading ? (
        <div className="flex h-64 items-center justify-center glass-panel rounded-md border border-border/50">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : isError ? (
        <div className="flex h-64 flex-col items-center justify-center text-destructive glass-panel rounded-md border border-border/50">
          <ShieldAlert className="h-8 w-8 mb-2" />
          <p>Failed to load MITRE ATT&CK Matrix.</p>
        </div>
      ) : !matrix || matrix.length === 0 ? (
        <div className="flex h-64 items-center justify-center text-muted-foreground glass-panel rounded-md border border-border/50">
          No matrix data available.
        </div>
      ) : (
        <div className="overflow-x-auto pb-4">
          <div className="flex gap-4 min-w-max">
            {matrix.map((tactic: MitreTactic) => (
              <div key={tactic.id} className="w-[280px] flex-shrink-0 flex flex-col gap-3">
                <div className="glass-panel p-3 border-b-2 border-primary rounded-t-md rounded-b-none bg-primary/5 text-center">
                  <h3 className="font-bold text-foreground text-sm uppercase tracking-wider">{tactic.name}</h3>
                  <p className="text-xs text-muted-foreground mt-1">{tactic.id}</p>
                </div>
                
                <div className="flex flex-col gap-2">
                  {tactic.techniques.map((tech: MitreTechnique) => (
                    <div 
                      key={tech.id} 
                      className={`
                        p-3 rounded-md border text-sm transition-all duration-300 relative overflow-hidden
                        ${tech.active 
                          ? 'border-red-500/50 bg-red-500/10 shadow-[0_0_10px_rgba(239,68,68,0.2)]' 
                          : 'border-border/50 bg-secondary/20 hover:bg-secondary/40'}
                      `}
                    >
                      {tech.active && (
                        <div className="absolute top-0 left-0 w-1 h-full bg-red-500 animate-pulse" />
                      )}
                      <div className="flex justify-between items-start gap-2">
                        <span className={`font-medium ${tech.active ? 'text-red-400' : 'text-foreground'}`}>
                          {tech.name}
                        </span>
                        {tech.active && <Crosshair className="h-4 w-4 text-red-500 flex-shrink-0 animate-pulse" />}
                      </div>
                      <div className="text-xs text-muted-foreground mt-2">{tech.id}</div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
