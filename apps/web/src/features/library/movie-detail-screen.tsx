'use client';

import Link from 'next/link';
import type { MovieCopyDto } from '@cine-vault/shared';
import { type FormEvent, useState } from 'react';
import { ArrowLeft, Bookmark, Clock, Plus, Sparkles, Star, Trash2, Users } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { AuthGate } from '@/components/auth-gate';
import { MoviePoster } from '@/components/catalog/movie-poster';
import { TmdbMatchDialog } from '@/components/catalog/tmdb-match-dialog';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  ConfirmDialog,
  Dialog,
  EmptyState,
  FormatCombobox,
  Input,
  NumberInput,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TableSkeleton,
} from '@/components/ui';
import { useAuth } from '@/hooks/use-auth';
import { useWatchlistMutations } from '@/hooks/use-catalog';
import {
  useMovieDetailQuery,
  useMovieFacetsQuery,
  useMovieMutations,
  useTmdbStatusQuery,
} from '@/hooks/use-movies';
import { formatMoneyVnd } from '@/utils/format';

export function MovieDetailScreen({ movieId }: { movieId: string }) {
  const t = useTranslations('movieDetail');
  const tLib = useTranslations('library');
  const tCommon = useTranslations('common');
  const locale = useLocale();
  const { isAuthenticated, isAdmin } = useAuth();

  const movieQuery = useMovieDetailQuery(movieId, isAuthenticated);
  const facetsQuery = useMovieFacetsQuery(isAuthenticated && isAdmin);
  const tmdbStatusQuery = useTmdbStatusQuery(isAuthenticated && isAdmin);
  const { addCopyMutation, deleteCopyMutation } = useMovieMutations();
  const { addMutation: addWatchlistMutation } = useWatchlistMutations();

  const [copyDialogOpen, setCopyDialogOpen] = useState(false);
  const [tmdbDialogOpen, setTmdbDialogOpen] = useState(false);
  const [deletingCopy, setDeletingCopy] = useState<MovieCopyDto | null>(null);
  const [homeCode, setHomeCode] = useState('');
  const [catalogNumber, setCatalogNumber] = useState('');
  const [format, setFormat] = useState('');
  const [audioSpec, setAudioSpec] = useState('');
  const [edition, setEdition] = useState('');
  const [price, setPrice] = useState('');

  async function handleAddCopy(e: FormEvent) {
    e.preventDefault();
    const parsedPrice = price.trim() ? Number(price.trim()) : undefined;

    await addCopyMutation.mutateAsync({
      movieId,
      payload: {
        homeCode: homeCode.trim() || undefined,
        catalogNumber: catalogNumber.trim() || undefined,
        format: format.trim() || undefined,
        audioSpec: audioSpec.trim() || undefined,
        edition: edition.trim() || undefined,
        price: Number.isFinite(parsedPrice) ? parsedPrice : undefined,
      },
    });

    setCopyDialogOpen(false);
    setHomeCode('');
    setCatalogNumber('');
    setFormat('');
    setAudioSpec('');
    setEdition('');
    setPrice('');
  }

  const movie = movieQuery.data;
  const tmdbConfigured = tmdbStatusQuery.data?.configured ?? false;

  return (
    <>
      <Link
        href="/library"
        className="mb-5 inline-flex items-center gap-2 text-sm text-muted transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        {t('backToLibrary')}
      </Link>

      <AuthGate>
        {movieQuery.isLoading ? (
          <Card>
            <CardContent>
              <TableSkeleton rows={5} />
            </CardContent>
          </Card>
        ) : movieQuery.isError || !movie ? (
          <Card>
            <CardContent className="py-12 text-center text-sm text-danger">
              {tLib('loadError')}
            </CardContent>
          </Card>
        ) : (
          <>
            <Card className="relative overflow-hidden">
              {movie.backdropUrl && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-20"
                  style={{ backgroundImage: `url(${movie.backdropUrl})` }}
                />
              )}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-linear-to-r from-surface via-surface/92 to-surface/80"
              />

              <CardContent className="relative grid gap-6 p-6 md:grid-cols-[13.5rem_1fr]">
                <div className="mx-auto w-44 md:w-full">
                  <MoviePoster
                    posterUrl={movie.posterUrl}
                    title={movie.title}
                    releaseYear={movie.releaseYear}
                    catalogNumber={movie.copies[0]?.homeCode || movie.copies[0]?.catalogNumber}
                    className="shadow-panel"
                  />
                </div>

                <div className="flex flex-col justify-between gap-5">
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="text-[11px] font-semibold tracking-wider text-accent-foreground uppercase">
                          {t('eyebrow')}
                        </p>
                        <h1 className="mt-1 font-display text-2xl font-medium tracking-tight text-foreground sm:text-3xl">
                          {movie.title}
                        </h1>
                        {(movie.vietnameseTitle ||
                          (movie.originalTitle && movie.originalTitle !== movie.title)) && (
                          <p className="mt-1 text-sm text-muted">
                            {[
                              movie.vietnameseTitle,
                              movie.originalTitle && movie.originalTitle !== movie.title
                                ? movie.originalTitle
                                : null,
                            ]
                              .filter(Boolean)
                              .join(' · ')}
                          </p>
                        )}
                      </div>

                      {isAdmin && (
                        <div className="flex flex-wrap gap-2">
                          {tmdbConfigured && (
                            <Button variant="secondary" onClick={() => setTmdbDialogOpen(true)}>
                              <Sparkles className="size-4" />
                              {movie.tmdbId ? t('rematchTmdb') : t('matchTmdb')}
                            </Button>
                          )}
                          <Button
                            variant="secondary"
                            disabled={addWatchlistMutation.isPending}
                            onClick={() => addWatchlistMutation.mutate({ movieId: movie.id })}
                          >
                            <Bookmark className="size-4" />
                            {t('addToWatchlist')}
                          </Button>
                          <Button variant="primary" onClick={() => setCopyDialogOpen(true)}>
                            <Plus className="size-4" />
                            {t('addCopy')}
                          </Button>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {movie.releaseYear && (
                        <Badge variant="blue" className="font-mono">
                          {movie.releaseYear}
                        </Badge>
                      )}
                      {movie.runtimeMinutes && (
                        <Badge variant="cream">
                          <Clock className="size-3" />
                          {movie.runtimeMinutes} {t('runtimeUnit')}
                        </Badge>
                      )}
                      {movie.tmdbRating && (
                        <Badge variant="cream" className="font-mono">
                          <Star className="size-3 fill-warning text-warning" />
                          {movie.tmdbRating} TMDB
                        </Badge>
                      )}
                      {movie.genres.map((genre) => (
                        <Badge key={genre} variant="brown">
                          {genre}
                        </Badge>
                      ))}
                    </div>

                    <div>
                      <h2 className="text-sm font-semibold tracking-wide text-foreground uppercase">
                        {t('overview')}
                      </h2>
                      <p className="mt-1.5 text-sm leading-7 text-muted">
                        {movie.overview || t('noOverview')}
                      </p>
                    </div>
                  </div>

                  {(movie.director || movie.cast.length > 0) && (
                    <div className="flex flex-wrap gap-x-6 gap-y-2 border-t border-border/80 pt-3 text-xs text-muted">
                      {movie.director && (
                        <div>
                          <span className="font-semibold text-foreground">{t('director')}: </span>
                          <span>{movie.director}</span>
                        </div>
                      )}
                      {movie.cast.length > 0 && (
                        <div className="flex items-center gap-1.5">
                          <Users className="size-3.5 text-muted" />
                          <span className="font-semibold text-foreground">{t('cast')}: </span>
                          <span>{movie.cast.join(', ')}</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card className="mt-6">
              <CardHeader className="flex flex-row items-center justify-between gap-2">
                <CardTitle>
                  {t('ownedCopies')} ({movie.copies.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                {movie.copies.length === 0 ? (
                  <EmptyState title={t('noCopiesTitle')} description={t('noCopiesDescription')} />
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>{tLib('colHomeCode')}</TableHead>
                        <TableHead>{tLib('colCatalog')}</TableHead>
                        <TableHead>{tLib('colFormat')}</TableHead>
                        <TableHead>{tLib('colAudio')}</TableHead>
                        <TableHead>{t('edition')}</TableHead>
                        {isAdmin && <TableHead>{t('price')}</TableHead>}
                        {isAdmin && <TableHead>{t('purchaseBatch')}</TableHead>}
                        {isAdmin && (
                          <TableHead className="text-right">{tLib('colActions')}</TableHead>
                        )}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {movie.copies.map((copy) => (
                        <TableRow key={copy.id}>
                          <TableCell className="font-mono text-xs font-semibold text-foreground">
                            {copy.homeCode ?? '—'}
                          </TableCell>
                          <TableCell className="font-mono text-xs font-semibold text-accent-foreground">
                            <div>{copy.catalogNumber ?? '—'}</div>
                            {copy.rawTitle && (
                              <p
                                title={copy.rawTitle}
                                className="mt-0.5 max-w-48 truncate font-sans text-[10px] font-normal text-muted"
                              >
                                {copy.rawTitle}
                              </p>
                            )}
                          </TableCell>
                          <TableCell>
                            {copy.format ? (
                              <Badge variant="blue" className="font-mono">
                                {copy.format}
                              </Badge>
                            ) : (
                              '—'
                            )}
                          </TableCell>
                          <TableCell className="font-mono text-xs text-muted">
                            {copy.audioSpec ?? '—'}
                          </TableCell>
                          <TableCell className="text-sm">{copy.edition ?? '—'}</TableCell>
                          {isAdmin && (
                            <TableCell className="font-mono text-xs whitespace-nowrap">
                              {formatMoneyVnd(copy.price, locale)}
                            </TableCell>
                          )}
                          {isAdmin && (
                            <TableCell className="text-xs">
                              {copy.purchaseBatchId && copy.purchaseBatchTitle ? (
                                <Link
                                  href={`/purchases/${copy.purchaseBatchId}`}
                                  className="text-accent-foreground underline underline-offset-4"
                                >
                                  {copy.purchaseBatchTitle}
                                </Link>
                              ) : (
                                <span className="text-muted">—</span>
                              )}
                            </TableCell>
                          )}
                          {isAdmin && (
                            <TableCell className="text-right">
                              <Button
                                variant="ghost"
                                size="sm"
                                disabled={deleteCopyMutation.isPending}
                                onClick={() => setDeletingCopy(copy)}
                                className="text-danger hover:bg-danger-soft hover:text-danger"
                              >
                                <Trash2 className="size-3.5" />
                              </Button>
                            </TableCell>
                          )}
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>

            <Dialog
              open={copyDialogOpen}
              onOpenChange={setCopyDialogOpen}
              title={t('addCopyTitle')}
              description={t('addCopyDescription')}
              footer={
                <>
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => setCopyDialogOpen(false)}
                  >
                    {tCommon('cancel')}
                  </Button>
                  <Button
                    type="submit"
                    form="add-copy-form"
                    variant="primary"
                    disabled={addCopyMutation.isPending}
                  >
                    {addCopyMutation.isPending ? tCommon('saving') : t('addCopy')}
                  </Button>
                </>
              }
            >
              <form id="add-copy-form" onSubmit={handleAddCopy} className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <Input
                    label={tLib('addCopy.homeCode')}
                    value={homeCode}
                    onChange={(e) => setHomeCode(e.target.value)}
                    placeholder="H-001"
                  />
                  <Input
                    label={tLib('addCopy.catalogNumber')}
                    value={catalogNumber}
                    onChange={(e) => setCatalogNumber(e.target.value)}
                    placeholder="B7074"
                  />
                </div>
                <FormatCombobox
                  label={tLib('addCopy.format')}
                  value={format}
                  onValueChange={setFormat}
                  options={facetsQuery.data?.formats ?? []}
                  placeholder="2D 25G, 4K 66G…"
                />
                <Input
                  label={tLib('addCopy.audioSpec')}
                  value={audioSpec}
                  onChange={(e) => setAudioSpec(e.target.value)}
                  placeholder="TrueHD 7.1.4 Dolby Atmos"
                />
                <div className="grid grid-cols-2 gap-3">
                  <Input
                    label={tLib('addCopy.edition')}
                    value={edition}
                    onChange={(e) => setEdition(e.target.value)}
                    placeholder="Collector Steelbook"
                  />
                  <NumberInput
                    label={tLib('addCopy.price')}
                    unit="VND"
                    value={price}
                    onValueChange={setPrice}
                  />
                </div>
              </form>
            </Dialog>

            <TmdbMatchDialog open={tmdbDialogOpen} movie={movie} onOpenChange={setTmdbDialogOpen} />

            <ConfirmDialog
              open={Boolean(deletingCopy)}
              onOpenChange={(open) => {
                if (!open) setDeletingCopy(null);
              }}
              title={t('confirmDeleteCopyTitle')}
              description={t('confirmDeleteCopyDescription', {
                label:
                  deletingCopy?.homeCode ??
                  deletingCopy?.catalogNumber ??
                  deletingCopy?.edition ??
                  'Copy',
              })}
              confirmLabel={deleteCopyMutation.isPending ? tCommon('deleting') : tCommon('delete')}
              cancelLabel={tCommon('cancel')}
              loading={deleteCopyMutation.isPending}
              onConfirm={async () => {
                if (!deletingCopy) return;
                await deleteCopyMutation.mutateAsync(deletingCopy.id);
                setDeletingCopy(null);
              }}
            />
          </>
        )}
      </AuthGate>
    </>
  );
}
