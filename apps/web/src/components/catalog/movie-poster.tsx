'use client';

import { useState } from 'react';
import { cn } from '@/utils/cn';

export function MoviePoster({
  posterUrl,
  title,
  releaseYear,
  catalogNumber,
  className,
  compact = false,
}: {
  posterUrl?: string | null;
  title: string;
  releaseYear?: number | null;
  catalogNumber?: string | null;
  className?: string;
  compact?: boolean;
}) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const imgFailed = Boolean(posterUrl && failedUrl === posterUrl);

  if (posterUrl && !imgFailed) {
    return (
      <div
        className={cn(
          'relative aspect-2/3 w-full overflow-hidden rounded-control border border-border bg-warm/60',
          className,
        )}
      >
        <img
          src={posterUrl}
          alt={title}
          loading="lazy"
          onError={() => setFailedUrl(posterUrl)}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
      </div>
    );
  }

  return (
    <div
      className={cn(
        'relative flex aspect-2/3 w-full flex-col justify-between overflow-hidden rounded-control border border-border-strong/70 bg-linear-to-b from-warm/70 to-surface',
        compact ? 'p-1.5' : 'p-3.5',
        className,
      )}
    >
      <div className="flex items-center justify-between gap-1">
        {!compact && catalogNumber ? (
          <span className="font-mono text-[10px] font-semibold tracking-wide text-accent-foreground uppercase">
            {catalogNumber}
          </span>
        ) : (
          <span className="size-1.5 rounded-full bg-border-strong" />
        )}
        {!compact && releaseYear && (
          <span className="font-mono text-[10px] text-muted">{releaseYear}</span>
        )}
      </div>

      <div className={compact ? 'text-center' : ''}>
        <p
          className={cn(
            'font-display leading-snug font-medium text-foreground',
            compact ? 'line-clamp-2 text-[9px]' : 'line-clamp-4 text-base',
          )}
        >
          {title}
        </p>
      </div>

      {!compact && <div className="h-0.5 w-6 rounded-full bg-accent-border" />}
    </div>
  );
}
