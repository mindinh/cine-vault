import Link from 'next/link';
import { Film } from 'lucide-react';
import type { MoviePreview } from '@/features/catalog/preview-data';
import { Badge } from '@/components/ui/badge';
export function MovieCard({ movie, badge }: { movie: MoviePreview; badge?: string }) {
  return (
    <Link
      href={'/library/' + movie.id}
      className="group block overflow-hidden rounded-panel border border-border bg-surface shadow-panel"
    >
      <div className="flex aspect-[4/3] flex-col justify-between bg-brand p-5 text-primary-foreground">
        <Film className="size-5 opacity-70" />
        <div>
          <p className="font-mono text-xs opacity-80">{movie.year}</p>
          <p className="mt-1 text-lg leading-tight font-semibold">{movie.title}</p>
        </div>
      </div>
      <div className="p-4">
        <p className="font-medium group-hover:text-accent-foreground">{movie.title}</p>
        <p className="mt-1 text-xs text-muted">
          {movie.genre} · {movie.runtime} min
        </p>
        {badge && (
          <div className="mt-3">
            <Badge variant="blue">{badge}</Badge>
          </div>
        )}
      </div>
    </Link>
  );
}
