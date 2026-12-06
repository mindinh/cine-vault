import { cn } from '@/utils/cn';

export function ProgressBar({
  value,
  max = 100,
  showPercent = false,
  className,
}: {
  value: number;
  max?: number;
  showPercent?: boolean;
  className?: string;
}) {
  const safeMax = max > 0 ? max : 100;
  const pct = Math.min(100, Math.max(0, Math.round((value / safeMax) * 100)));

  return (
    <div className={cn('flex items-center gap-2.5', className)}>
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
        className="h-1.5 flex-1 overflow-hidden rounded-full bg-warm"
      >
        <div
          className="h-full rounded-full bg-primary transition-all duration-300"
          style={{ width: `${pct}%` }}
        />
      </div>
      {showPercent && <span className="font-mono text-[11px] font-medium text-muted">{pct}%</span>}
    </div>
  );
}
