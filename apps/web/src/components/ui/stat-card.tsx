import type { ReactNode } from 'react';
import { cn } from '@/utils/cn';
import { Card } from './card';

export function StatCard({
  label,
  value,
  subtext,
  icon,
  className,
}: {
  label: string;
  value: string;
  subtext?: string;
  icon: ReactNode;
  className?: string;
}) {
  return (
    <Card className={cn('transition-all hover:border-border-strong', className)}>
      <div className="flex items-start justify-between gap-3 p-4">
        <div className="min-w-0">
          <p className="text-xs font-medium text-muted">{label}</p>
          <p className="mt-1.5 truncate text-xl font-semibold tracking-tight text-foreground tabular-nums sm:text-2xl">
            {value}
          </p>
          {subtext && <p className="mt-0.5 truncate text-[11px] text-muted">{subtext}</p>}
        </div>
        <div className="flex size-9 shrink-0 items-center justify-center rounded-control border border-accent-border/60 bg-accent-soft/75 text-accent-foreground [&_svg]:size-4">
          {icon}
        </div>
      </div>
    </Card>
  );
}
