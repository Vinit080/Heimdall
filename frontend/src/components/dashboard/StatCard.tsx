import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface StatCardProps {
  title: string;
  value: string | number;
  icon?: ReactNode;
  description?: string;
  className?: string;
  valueClassName?: string;
}

export function StatCard({ title, value, icon, description, className, valueClassName }: StatCardProps) {
  return (
    <div className={cn(
      "glass-panel tactical-corner relative p-5 flex flex-col justify-between overflow-hidden group",
      className
    )}>
      {/* Top Header Row */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-slate-400 dark:bg-slate-500 group-hover:bg-primary transition-colors"></span>
          <span className="text-[11px] font-mono font-medium uppercase tracking-wider text-muted-foreground">
            {title}
          </span>
        </div>
        {icon && (
          <div className="text-muted-foreground/70 group-hover:text-foreground transition-colors p-1.5 rounded bg-secondary/50">
            {icon}
          </div>
        )}
      </div>

      {/* Main Numerical Readout */}
      <div className="my-3">
        <div className={cn("text-3xl lg:text-4xl font-mono font-bold tracking-tight text-foreground", valueClassName)}>
          {value}
        </div>
      </div>

      {/* Bottom Telemetry Tag */}
      {description && (
        <div className="pt-2 border-t border-border/50 flex items-center justify-between text-[11px] font-mono text-muted-foreground">
          <span className="truncate">{description}</span>
          <span className="opacity-40 text-[9px]">SYNC // OK</span>
        </div>
      )}
    </div>
  );
}
