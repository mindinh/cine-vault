'use client';

import Link from 'next/link';
import type { MovieItemDto } from '@cine-vault/shared';
import { Pencil, Sparkles, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { MoviePoster } from '@/components/catalog/movie-poster';
import {
  Badge,
  Button,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui';

export function LibraryTable({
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
    <Table>
      <caption className="sr-only">{t('title')}</caption>
      <TableHeader>
        <TableRow>
          <TableHead className="w-12" />
          <TableHead>{t('colHomeCode')}</TableHead>
          <TableHead>{t('colCatalog')}</TableHead>
          <TableHead>{t('colMovie')}</TableHead>
          <TableHead>{t('colFormat')}</TableHead>
          <TableHead>{t('colAudio')}</TableHead>
          <TableHead>{t('colYear')}</TableHead>
          {isAdmin && <TableHead className="text-right">{t('colActions')}</TableHead>}
        </TableRow>
      </TableHeader>
      <TableBody>
        {movies.map((movie) => {
          const primaryCopy = movie.copies[0];
          const isDeleting = deletingId === movie.id;

          return (
            <TableRow key={movie.id} className="group">
              <TableCell className="w-12 py-2">
                <Link href={`/library/${movie.id}`} className="block w-9">
                  <MoviePoster
                    posterUrl={movie.posterUrl}
                    title={movie.title}
                    releaseYear={movie.releaseYear}
                    compact
                  />
                </Link>
              </TableCell>
              <TableCell className="font-mono text-xs font-medium text-foreground">
                {primaryCopy?.homeCode ?? '—'}
              </TableCell>
              <TableCell className="font-mono text-xs font-medium text-accent-foreground">
                {primaryCopy?.catalogNumber ?? '—'}
              </TableCell>
              <TableCell className="min-w-52">
                <Link
                  href={`/library/${movie.id}`}
                  className="font-semibold text-foreground transition-colors hover:text-accent-foreground"
                >
                  {movie.title}
                </Link>
                {movie.vietnameseTitle && (
                  <p className="mt-0.5 text-xs text-muted">{movie.vietnameseTitle}</p>
                )}
              </TableCell>
              <TableCell>
                {primaryCopy?.format ? (
                  <Badge variant="blue" className="font-mono">
                    {primaryCopy.format}
                  </Badge>
                ) : (
                  <span className="text-xs text-muted">—</span>
                )}
              </TableCell>
              <TableCell className="max-w-48 truncate font-mono text-xs text-muted">
                {primaryCopy?.audioSpec ?? '—'}
              </TableCell>
              <TableCell className="font-mono text-xs text-muted">
                {movie.releaseYear ?? '—'}
              </TableCell>
              {isAdmin && (
                <TableCell className="text-right">
                  <div className="inline-flex items-center justify-end gap-1">
                    {tmdbConfigured && onEnrich && !movie.tmdbId && (
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label={`${t('enrichAction')} ${movie.title}`}
                        onClick={() => onEnrich(movie)}
                        className="text-accent-foreground"
                      >
                        <Sparkles className="size-3.5" />
                        <span className="sr-only sm:not-sr-only">{t('enrichAction')}</span>
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label={`${t('editAction')} ${movie.title}`}
                      onClick={() => onEdit(movie)}
                    >
                      <Pencil className="size-3.5" />
                      <span className="sr-only sm:not-sr-only">{t('editAction')}</span>
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={isDeleting}
                      aria-label={`${t('deleteAction')} ${movie.title}`}
                      onClick={() => onDelete(movie)}
                      className="text-danger hover:bg-danger-soft hover:text-danger"
                    >
                      <Trash2 className="size-3.5" />
                      <span className="sr-only sm:not-sr-only">
                        {isDeleting ? t('deleting') : t('deleteAction')}
                      </span>
                    </Button>
                  </div>
                </TableCell>
              )}
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
