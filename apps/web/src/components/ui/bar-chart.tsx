import { cn } from '@/utils/cn';

export interface BarChartDatum {
  label: string;
  value: number;
  hint?: string;
}

export function BarChart({
  data,
  unit = '',
  className,
}: {
  data: readonly BarChartDatum[];
  unit?: string;
  className?: string;
}) {
  if (data.length === 0) {
    return null;
  }

  const maxValue = Math.max(...data.map((d) => d.value), 1);
  let peakIndex = 0;
  data.forEach((d, idx) => {
    if (d.value > (data[peakIndex]?.value ?? 0)) {
      peakIndex = idx;
    }
  });

  return (
    <div className={cn('flex flex-col gap-2.5', className)}>
      <div className="flex h-40 items-end gap-2.5 pt-7 sm:gap-4">
        {data.map((item, idx) => {
          const pct = Math.max(8, Math.round((item.value / maxValue) * 100));
          const isPeak = idx === peakIndex && item.value > 0;

          return (
            <div key={item.label} className="group flex h-full flex-1 flex-col items-center">
              <div className="relative flex h-full w-full max-w-12 items-end rounded-control border border-border/70 bg-warm/45 p-1">
                {isPeak && (
                  <div className="absolute -top-7 left-1/2 -translate-x-1/2 rounded-full border border-accent-border bg-accent-soft px-2 py-0.5 font-mono text-[10px] font-semibold whitespace-nowrap text-accent-foreground shadow-2xs">
                    {item.value}
                    {unit ? ` ${unit}` : ''}
                  </div>
                )}
                <div
                  title={item.hint ?? `${item.label}: ${item.value}${unit ? ` ${unit}` : ''}`}
                  className={cn(
                    'w-full rounded-[calc(var(--cv-radius-control)-4px)] transition-all duration-300',
                    isPeak
                      ? 'bg-primary shadow-control'
                      : 'bg-border-strong/75 group-hover:bg-primary/45',
                  )}
                  style={{ height: `${pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex items-center gap-2.5 sm:gap-4">
        {data.map((item, idx) => (
          <div key={item.label} className="flex-1 text-center">
            <p
              className={cn(
                'truncate text-[11px] font-medium',
                idx === peakIndex ? 'text-foreground' : 'text-muted',
              )}
            >
              {item.label}
            </p>
            <p className="font-mono text-[11px] text-muted">{item.value}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
