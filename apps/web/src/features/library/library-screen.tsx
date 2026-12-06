'use client';

import Link from 'next/link';
import type { MovieItemDto } from '@cine-vault/shared';
import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Download, LayoutGrid, Plus, Shuffle, Sparkles, Table2, Upload } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { AuthGate } from '@/components/auth-gate';
import { TmdbMatchDialog } from '@/components/catalog/tmdb-match-dialog';
import { PageHeader } from '@/components/layout/page-header';
import {
  Badge,
  Button,
  buttonVariants,
  Card,
  CardContent,
  CardGridSkeleton,
  ConfirmDialog,
  EmptyState,
  Pagination,
  ProgressBar,
  SearchInput,
  SegmentedControl,
  Select,
  TableSkeleton,
} from '@/components/ui';
import { LibraryGrid } from '@/features/library/library-grid';
import { LibraryTable } from '@/features/library/library-table';
import { MovieFormDialog } from '@/features/library/movie-form-dialog';
import { useAuth } from '@/hooks/use-auth';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import {
  useMovieFacetsQuery,
  useMovieMutations,
  useMoviesQuery,
  useTmdbStatusQuery,
} from '@/hooks/use-movies';
import {
  downloadCopiesXlsx,
  enrichMovieFromTmdb,
  fetchMovies,
  matchTmdbBatch,
} from '@/lib/api/client';
import { useUiStore } from '@/stores/ui-store';
import { triggerBlobDownload } from '@/utils/format';

function readInitialSearchParam(name: string): string {
  if (typeof window === 'undefined') return '';
  return new URLSearchParams(window.location.search).get(name) ?? '';
}

export function LibraryScreen() {
  const t = useTranslations('library');
  const tCommon = useTranslations('common');
  const locale = useLocale();
  const queryClient = useQueryClient();
  const pushToast = useUiStore((s) => s.pushToast);

  const [viewOverride, setViewOverride] = useState<'table' | 'grid' | null>(null);
  const [search, setSearch] = useState(() => readInitialSearchParam('q'));
  const [formatFilter, setFormatFilter] = useState('all');
  const [yearFilter, setYearFilter] = useState('all');
  const [genreFilter, setGenreFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [exporting, setExporting] = useState(false);
  const [randomMovie, setRandomMovie] = useState<MovieItemDto | null>(null);

  const [dialogMode, setDialogMode] = useState<'create' | 'edit' | null>(() =>
    readInitialSearchParam('new') === '1' ? 'create' : null,
  );
  const [editingMovie, setEditingMovie] = useState<MovieItemDto | null>(null);
  const [deletingMovie, setDeletingMovie] = useState<MovieItemDto | null>(null);
  const [enrichingMovie, setEnrichingMovie] = useState<MovieItemDto | null>(null);
  const [batchEnrichState, setBatchEnrichState] = useState<{
    running: boolean;
    done: number;
    total: number;
  } | null>(null);

  const debouncedSearch = useDebouncedValue(search, 250);
  const { isAuthenticated, isAdmin } = useAuth();
  const view = viewOverride ?? 'grid';

  const parsedYear = yearFilter !== 'all' ? Number.parseInt(yearFilter, 10) : undefined;

  const moviesQuery = useMoviesQuery(
    {
      search: debouncedSearch,
      format: formatFilter,
      year: parsedYear,
      genre: genreFilter,
      page,
      limit: 20,
    },
    isAuthenticated,
  );
  const facetsQuery = useMovieFacetsQuery(isAuthenticated);
  const tmdbStatusQuery = useTmdbStatusQuery(isAuthenticated && isAdmin);
  const { createMutation, updateMutation, deleteMutation, randomMutation } = useMovieMutations();

  const items = moviesQuery.data?.items ?? [];
  const total = moviesQuery.data?.total ?? 0;
  const facets = facetsQuery.data ?? { formats: [], years: [], genres: [] };
  const tmdbConfigured = tmdbStatusQuery.data?.configured ?? false;

  const topFormats = facets.formats.slice(0, 5);
  const extraFormats = facets.formats.slice(5);
  const hasActiveFilters =
    Boolean(search) || formatFilter !== 'all' || yearFilter !== 'all' || genreFilter !== 'all';

  async function handleExportXlsx() {
    setExporting(true);
    try {
      const blob = await downloadCopiesXlsx(
        {
          search: debouncedSearch,
          format: formatFilter,
          year: parsedYear,
          genre: genreFilter,
        },
        locale,
      );
      triggerBlobDownload(blob, 'cinevault-copies.xlsx');
      pushToast({
        tone: 'success',
        title: locale === 'vi' ? 'Đã tải file Excel' : 'Downloaded cinevault-copies.xlsx',
      });
    } catch (error) {
      pushToast({
        tone: 'error',
        title: error instanceof Error ? error.message : 'Export failed',
      });
    } finally {
      setExporting(false);
    }
  }

  async function handleRandomPick() {
    const result = await randomMutation.mutateAsync(formatFilter);
    if (!result.movie) {
      setRandomMovie(null);
      pushToast({ tone: 'info', title: t('randomEmpty') });
      return;
    }
    setRandomMovie(result.movie);
  }

  async function handleBatchEnrichUnenriched() {
    try {
      const pageRes = await fetchMovies({ unenriched: true, page: 1, limit: 100 }, locale);
      const targets = pageRes.items;
      if (targets.length === 0) {
        pushToast({ tone: 'info', title: t('batchEnrichNone') });
        return;
      }

      setBatchEnrichState({ running: true, done: 0, total: targets.length });
      let applied = 0;
      let needsManual = 0;

      for (let i = 0; i < targets.length; i += 20) {
        const chunk = targets.slice(i, i + 20);
        const matchResponse = await matchTmdbBatch(
          chunk.map((m, idx) => ({
            rowNumber: idx + 1,
            title: m.title,
            vietnameseTitle: m.vietnameseTitle,
            releaseYear: m.releaseYear,
          })),
          locale,
        );

        for (let j = 0; j < chunk.length; j += 1) {
          const movie = chunk[j];
          const res = matchResponse.results[j];
          if (movie && res?.status === 'exact' && res.selected) {
            await enrichMovieFromTmdb(
              movie.id,
              { tmdbId: res.selected.tmdbId, overwrite: false },
              locale,
            );
            applied += 1;
          } else {
            needsManual += 1;
          }
        }
        setBatchEnrichState({
          running: true,
          done: Math.min(i + chunk.length, targets.length),
          total: targets.length,
        });
      }

      void queryClient.invalidateQueries({ queryKey: ['movies'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      pushToast({
        tone: 'success',
        title: t('batchEnrichDone', { applied, manual: needsManual }),
      });
    } catch (error) {
      pushToast({
        tone: 'error',
        title: error instanceof Error ? error.message : 'TMDB enrichment failed',
      });
    } finally {
      setBatchEnrichState(null);
    }
  }

  function openCreateDialog() {
    createMutation.reset();
    setEditingMovie(null);
    setDialogMode('create');
  }

  function openEditDialog(movie: MovieItemDto) {
    updateMutation.reset();
    setEditingMovie(movie);
    setDialogMode('edit');
  }

  const formError =
    dialogMode === 'edit'
      ? (updateMutation.error?.message ?? null)
      : (createMutation.error?.message ?? null);

  return (
    <>
      <PageHeader
        eyebrow={t('eyebrow')}
        title={t('title')}
        description={t('description')}
        actions={
          isAuthenticated ? (
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="secondary"
                onClick={() => void handleRandomPick()}
                disabled={randomMutation.isPending}
              >
                <Shuffle className="size-4" />
                {t('randomPick')}
              </Button>
              <Button
                variant="secondary"
                onClick={() => void handleExportXlsx()}
                disabled={exporting}
              >
                <Download className="size-4" />
                {t('exportXlsx')}
              </Button>
              {isAdmin && (
                <>
                  {tmdbConfigured && (
                    <Button
                      variant="secondary"
                      disabled={Boolean(batchEnrichState?.running)}
                      onClick={() => void handleBatchEnrichUnenriched()}
                    >
                      <Sparkles className="size-4" />
                      {t('enrichUnenriched')}
                    </Button>
                  )}
                  <Link href="/imports/new" className={buttonVariants({ variant: 'secondary' })}>
                    <Upload className="size-4" />
                    {t('importExcel')}
                  </Link>
                  <Button variant="primary" onClick={openCreateDialog}>
                    <Plus className="size-4" />
                    {t('addCopy.title')}
                  </Button>
                </>
              )}
            </div>
          ) : undefined
        }
      />

      <AuthGate>
        {batchEnrichState && (
          <Card className="mb-5 border-accent-border bg-accent-soft/45">
            <CardContent className="space-y-2 p-4">
              <div className="flex items-center justify-between text-xs font-medium text-foreground">
                <span>
                  {t('batchEnrichProgress', {
                    done: batchEnrichState.done,
                    total: batchEnrichState.total,
                  })}
                </span>
                <span className="font-mono">
                  {Math.round((batchEnrichState.done / Math.max(batchEnrichState.total, 1)) * 100)}%
                </span>
              </div>
              <ProgressBar value={batchEnrichState.done} max={batchEnrichState.total} />
            </CardContent>
          </Card>
        )}

        {randomMovie && (
          <Card className="mb-5 border-accent-border bg-accent-soft/45">
            <CardContent className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center">
              <div>
                <Badge variant="blue">{t('randomPickTitle')}</Badge>
                <p className="mt-1.5 font-display text-lg font-medium text-foreground">
                  {randomMovie.title}{' '}
                  {randomMovie.releaseYear && (
                    <span className="font-mono text-sm font-normal text-muted">
                      ({randomMovie.releaseYear})
                    </span>
                  )}
                </p>
                {randomMovie.vietnameseTitle && (
                  <p className="text-xs text-muted">{randomMovie.vietnameseTitle}</p>
                )}
              </div>
              <div className="flex items-center gap-2">
                <Link
                  href={`/library/${randomMovie.id}`}
                  className={buttonVariants({ variant: 'primary', size: 'sm' })}
                >
                  {t('viewDetails')}
                </Link>
                <Button variant="ghost" size="sm" onClick={() => setRandomMovie(null)}>
                  ×
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        <Card>
          <div className="space-y-3 border-b border-border p-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <SearchInput
                aria-label={t('searchLabel')}
                placeholder={t('searchPlaceholder')}
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                onClear={() => {
                  setSearch('');
                  setPage(1);
                }}
                wrapperClassName="flex-1 lg:max-w-md"
              />

              <div className="flex flex-wrap items-center gap-2">
                {facets.years.length > 0 && (
                  <Select
                    label=""
                    aria-label={t('yearFilterLabel')}
                    value={yearFilter}
                    onValueChange={(value) => {
                      setYearFilter(value);
                      setPage(1);
                    }}
                    className="w-32"
                    options={[
                      { value: 'all', label: t('allYears') },
                      ...facets.years.map((y) => ({ value: String(y), label: String(y) })),
                    ]}
                  />
                )}

                {facets.genres.length > 0 && (
                  <Select
                    label=""
                    aria-label={t('genreFilterLabel')}
                    value={genreFilter}
                    onValueChange={(value) => {
                      setGenreFilter(value);
                      setPage(1);
                    }}
                    className="w-40"
                    options={[
                      { value: 'all', label: t('allGenres') },
                      ...facets.genres.map((g) => ({ value: g, label: g })),
                    ]}
                  />
                )}

                <SegmentedControl
                  aria-label={t('viewModeLabel')}
                  size="sm"
                  value={view}
                  onValueChange={setViewOverride}
                  options={[
                    {
                      value: 'grid',
                      label: t('gridView'),
                      icon: <LayoutGrid className="size-3.5" />,
                    },
                    {
                      value: 'table',
                      label: t('tableView'),
                      icon: <Table2 className="size-3.5" />,
                    },
                  ]}
                />
              </div>
            </div>

            {facets.formats.length > 0 && (
              <div
                className="flex flex-wrap items-center gap-1.5"
                role="group"
                aria-label={t('formatFilterLabel')}
              >
                <button
                  type="button"
                  onClick={() => {
                    setFormatFilter('all');
                    setPage(1);
                  }}
                  className={`rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${
                    formatFilter === 'all'
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-border bg-warm/45 text-muted hover:text-foreground'
                  }`}
                >
                  {t('allFormats')}
                </button>
                {topFormats.map((fmt) => {
                  const active = formatFilter.toLowerCase() === fmt.value.toLowerCase();
                  return (
                    <button
                      key={fmt.value}
                      type="button"
                      onClick={() => {
                        setFormatFilter(fmt.value);
                        setPage(1);
                      }}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-xs font-medium transition-colors ${
                        active
                          ? 'border-primary bg-primary text-primary-foreground'
                          : 'border-border bg-warm/45 text-muted hover:text-foreground'
                      }`}
                    >
                      <span>{fmt.value}</span>
                      <span className="opacity-70">{fmt.count}</span>
                    </button>
                  );
                })}
                {extraFormats.length > 0 && (
                  <Select
                    label=""
                    aria-label={t('moreFormatsLabel')}
                    value={
                      extraFormats.some((f) => f.value === formatFilter) ? formatFilter : '__more__'
                    }
                    onValueChange={(value) => {
                      if (value !== '__more__') {
                        setFormatFilter(value);
                        setPage(1);
                      }
                    }}
                    className="w-40"
                    options={[
                      { value: '__more__', label: t('moreFormats') },
                      ...extraFormats.map((f) => ({
                        value: f.value,
                        label: `${f.value} (${f.count})`,
                      })),
                    ]}
                  />
                )}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-warm/35 px-4 py-2 text-xs text-muted">
            <span className="font-medium">{t('moviesCount', { count: total })}</span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setFormatFilter('all');
                  setYearFilter('all');
                  setGenreFilter('all');
                  setPage(1);
                }}
                className="text-xs font-medium text-accent-foreground hover:underline"
              >
                {t('clearFilters')}
              </button>
            )}
          </div>

          {moviesQuery.isLoading ? (
            <CardContent>
              {view === 'table' ? <TableSkeleton rows={6} /> : <CardGridSkeleton count={8} />}
            </CardContent>
          ) : moviesQuery.isError ? (
            <CardContent className="py-12 text-center text-sm text-danger">
              {t('loadError')}
            </CardContent>
          ) : items.length === 0 ? (
            <CardContent>
              <EmptyState
                title={hasActiveFilters ? t('emptySearchTitle') : t('emptyCatalogTitle')}
                description={
                  hasActiveFilters ? t('emptySearchDescription') : t('emptyCatalogDescription')
                }
                action={
                  hasActiveFilters ? (
                    <Button
                      variant="secondary"
                      onClick={() => {
                        setSearch('');
                        setFormatFilter('all');
                        setYearFilter('all');
                        setGenreFilter('all');
                        setPage(1);
                      }}
                    >
                      {t('clearFilters')}
                    </Button>
                  ) : isAdmin ? (
                    <Button variant="primary" onClick={openCreateDialog}>
                      <Plus className="size-4" />
                      {t('addCopy.title')}
                    </Button>
                  ) : undefined
                }
              />
            </CardContent>
          ) : (
            <CardContent className="space-y-4">
              {view === 'table' ? (
                <LibraryTable
                  movies={items}
                  isAdmin={isAdmin}
                  tmdbConfigured={tmdbConfigured}
                  deletingId={deleteMutation.isPending ? (deleteMutation.variables ?? null) : null}
                  onEnrich={setEnrichingMovie}
                  onEdit={openEditDialog}
                  onDelete={setDeletingMovie}
                />
              ) : (
                <LibraryGrid
                  movies={items}
                  isAdmin={isAdmin}
                  tmdbConfigured={tmdbConfigured}
                  deletingId={deleteMutation.isPending ? (deleteMutation.variables ?? null) : null}
                  onEnrich={setEnrichingMovie}
                  onEdit={openEditDialog}
                  onDelete={setDeletingMovie}
                />
              )}

              <Pagination page={page} pageSize={20} totalItems={total} onPageChange={setPage} />
            </CardContent>
          )}
        </Card>

        <MovieFormDialog
          open={dialogMode !== null}
          mode={dialogMode ?? 'create'}
          initialMovie={editingMovie}
          formatOptions={facets.formats}
          submitting={createMutation.isPending || updateMutation.isPending}
          errorMessage={formError}
          onOpenChange={(open) => {
            if (!open) {
              setDialogMode(null);
              setEditingMovie(null);
            }
          }}
          onCreate={async (payload) => {
            await createMutation.mutateAsync(payload);
            setDialogMode(null);
          }}
          onUpdate={async (id, payload) => {
            await updateMutation.mutateAsync({ id, payload });
            setDialogMode(null);
            setEditingMovie(null);
          }}
        />

        <TmdbMatchDialog
          open={Boolean(enrichingMovie)}
          movie={enrichingMovie}
          onOpenChange={(open) => {
            if (!open) setEnrichingMovie(null);
          }}
        />

        <ConfirmDialog
          open={Boolean(deletingMovie)}
          onOpenChange={(open) => {
            if (!open) setDeletingMovie(null);
          }}
          title={t('confirmDeleteMovieTitle')}
          description={t('confirmDeleteMovieDescription', {
            title: deletingMovie?.title ?? '',
          })}
          confirmLabel={deleteMutation.isPending ? t('deleting') : t('deleteAction')}
          cancelLabel={tCommon('cancel')}
          loading={deleteMutation.isPending}
          onConfirm={async () => {
            if (!deletingMovie) return;
            await deleteMutation.mutateAsync(deletingMovie.id);
            setDeletingMovie(null);
          }}
        />
      </AuthGate>
    </>
  );
}
