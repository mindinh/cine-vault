'use client';

import Link from 'next/link';
import type { MovieItemDto } from '@cine-vault/shared';
import { Pencil, Sparkles, Star, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { MoviePoster } from '@/components/catalog/movie-poster';
import { Badge, Button } from '@/components/ui';

export function LibraryGrid({
  movies,
  isAdmin,
  tmdbConfigured,
  deletingId,
  onEnrich,
  onEdit,
  onDelete,
}: {
  movies: MovieItemDto[];
  isAdmin: boolean;
  tmdbConfigured?: boolean;
  deletingId: string | null;
  onEnrich?: (movie: MovieItemDto) => void;
  onEdit: (movie: MovieItemDto) => void;
  onDelete: (movie: MovieItemDto) => void;
}) {
  const t = useTranslations('library');

  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-5 md:grid-cols-4 xl:grid-cols-5">
      {movies.map((movie) => {
        const primaryCopy = movie.copies[0];
        const isDeleting = deletingId === movie.id;

        return (
          <article
            key={movie.id}
            className="group flex flex-col overflow-hidden rounded-panel border border-border bg-surface shadow-panel transition-all hover:border-border-strong"
          >
            <Link href={`/library/${movie.id}`} className="relative block">
              <MoviePoster
                posterUrl={movie.posterUrl}
                title={movie.title}
                releaseYear={movie.releaseYear}
                className="rounded-none border-0 border-b border-border/60"
              />

              {primaryCopy?.format && (
                <span className="absolute top-2 left-2 rounded-small border border-border/80 bg-surface/92 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-foreground shadow-control backdrop-blur-xs">
                  {primaryCopy.format}
                </span>
              )}

              {movie.tmdbRating && (
                <span className="absolute right-2 bottom-2 inline-flex items-center gap-0.5 rounded-small border border-border/80 bg-surface/92 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-foreground shadow-control backdrop-blur-xs">
                  <Star className="size-2.5 fill-warning text-warning" />
                  {movie.tmdbRating}
                </span>
              )}
            </Link>

            <div className="flex flex-1 flex-col justify-between p-3">
              <div>
                <Link
                  href={`/library/${movie.id}`}
                  className="line-clamp-2 text-sm leading-snug font-semibold text-foreground transition-colors group-hover:text-accent-foreground"
                >
                  {movie.title}
                </Link>
                {movie.vietnameseTitle && (
                  <p className="mt-0.5 line-clamp-1 text-xs text-muted">{movie.vietnameseTitle}</p>
                )}

                <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] text-muted">
                  {movie.releaseYear && <span className="font-mono">{movie.releaseYear}</span>}
                  {primaryCopy?.homeCode && (
                    <Badge variant="blue" className="px-1.5 py-0 font-mono text-[10px]">
                      {primaryCopy.homeCode}
                    </Badge>
                  )}
                  {primaryCopy?.catalogNumber && (
                    <Badge variant="cream" className="px-1.5 py-0 font-mono text-[10px]">
                      {primaryCopy.catalogNumber}
                    </Badge>
                  )}
                  {movie.copies.length > 1 && (
                    <span className="font-mono text-[10px] text-muted">×{movie.copies.length}</span>
                  )}
                </div>
              </div>

              {isAdmin && (
                <div className="mt-3 flex items-center justify-end gap-1 border-t border-border/70 pt-2">
                  {tmdbConfigured && onEnrich && (
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label={`${t('enrichAction')} ${movie.title}`}
                      onClick={() => onEnrich(movie)}
                      className="h-7 px-2 text-xs text-accent-foreground"
                    >
                      <Sparkles className="size-3" />
                      <span className="sr-only sm:not-sr-only">
                        {movie.tmdbId ? 'TMDB' : t('enrichAction')}
                      </span>
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`${t('editAction')} ${movie.title}`}
                    onClick={() => onEdit(movie)}
                    className="size-7"
                  >
                    <Pencil className="size-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    disabled={isDeleting}
                    aria-label={`${t('deleteAction')} ${movie.title}`}
                    onClick={() => onDelete(movie)}
                    className="size-7 text-danger hover:bg-danger-soft hover:text-danger"
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}
