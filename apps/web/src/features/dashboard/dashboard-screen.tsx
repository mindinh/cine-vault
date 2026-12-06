'use client';

import Link from 'next/link';
import type { MovieItemDto } from '@cine-vault/shared';
import { useState } from 'react';
import {
  ArrowUpRight,
  Bookmark,
  Disc3,
  Download,
  Film,
  FolderKanban,
  Plus,
  Receipt,
  Shuffle,
  Sparkles,
  Upload,
  Wallet,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { AuthGate } from '@/components/auth-gate';
import { MoviePoster } from '@/components/catalog/movie-poster';
import { PageHeader } from '@/components/layout/page-header';
import {
  Badge,
  BarChart,
  Button,
  buttonVariants,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  StatCard,
  StatCardsSkeleton,
  TableSkeleton,
} from '@/components/ui';
import { useAuth } from '@/hooks/use-auth';
import { useDashboardSummaryQuery } from '@/hooks/use-catalog';
import { useMovieMutations } from '@/hooks/use-movies';
import { downloadCopiesXlsx } from '@/lib/api/client';
import { useUiStore } from '@/stores/ui-store';
import { formatMoneyVnd, formatShortDate, triggerBlobDownload } from '@/utils/format';

export function DashboardScreen() {
  const t = useTranslations('dashboard');
  const tLib = useTranslations('library');
  const tNav = useTranslations('nav');
  const locale = useLocale();
  const pushToast = useUiStore((s) => s.pushToast);

  const { user, isAuthenticated, isAdmin } = useAuth();
  const summaryQuery = useDashboardSummaryQuery(isAuthenticated);
  const { randomMutation } = useMovieMutations();

  const [exporting, setExporting] = useState(false);
  const [tonightPick, setTonightPick] = useState<MovieItemDto | null>(null);

  const data = summaryQuery.data;
  const displayName = user?.name || user?.email?.split('@')[0] || 'Owner';

  const headerTitle = !isAuthenticated
    ? t('title')
    : isAdmin
      ? t('welcomeAdmin', { name: displayName })
      : t('welcomeUser', { name: displayName });

  const headerDescription = !isAuthenticated
    ? t('description')
    : isAdmin
      ? t('adminSubtitle')
      : t('userSubtitle');

  async function handleExport() {
    setExporting(true);
    try {
      const blob = await downloadCopiesXlsx({}, locale);
      triggerBlobDownload(blob, 'cinevault-copies.xlsx');
      pushToast({
        tone: 'success',
        title: locale === 'vi' ? 'Đã tải file Excel' : 'Downloaded cinevault-copies.xlsx',
      });
    } catch (error) {
      pushToast({ tone: 'error', title: error instanceof Error ? error.message : 'Export failed' });
    } finally {
      setExporting(false);
    }
  }

  async function handlePickTonight() {
    const result = await randomMutation.mutateAsync(undefined);
    if (!result.movie) {
      pushToast({ tone: 'info', title: tLib('randomEmpty') });
      return;
    }
    setTonightPick(result.movie);
  }

  const enrichedPercent =
    data && data.totalMovies > 0
      ? Math.round((data.enrichedMoviesCount / data.totalMovies) * 100)
      : 0;

  return (
    <>
      <PageHeader
        eyebrow={t('eyebrow')}
        title={headerTitle}
        description={headerDescription}
        actions={
          isAuthenticated ? (
            isAdmin ? (
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="secondary"
                  onClick={() => void handlePickTonight()}
                  disabled={randomMutation.isPending}
                >
                  <Shuffle className="size-4" />
                  {randomMutation.isPending ? t('picking') : t('pickTonight')}
                </Button>
                <Link href="/imports/new" className={buttonVariants({ variant: 'secondary' })}>
                  <Upload className="size-4" />
                  {tLib('importExcel')}
                </Link>
                <Link href="/library?new=1" className={buttonVariants({ variant: 'primary' })}>
                  <Plus className="size-4" />
                  {tLib('addCopy.title')}
                </Link>
              </div>
            ) : (
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="primary"
                  disabled={randomMutation.isPending}
                  onClick={() => void handlePickTonight()}
                >
                  <Shuffle className="size-4" />
                  {randomMutation.isPending ? t('picking') : t('pickTonight')}
                </Button>
                <Link href="/library" className={buttonVariants({ variant: 'secondary' })}>
                  <Film className="size-4" />
                  {t('viewLibrary')}
                </Link>
              </div>
            )
          ) : undefined
        }
      />

      <AuthGate>
        {summaryQuery.isLoading ? (
          <div className="space-y-6">
            <StatCardsSkeleton count={isAdmin ? 4 : 3} />
            <Card>
              <CardContent>
                <TableSkeleton rows={5} />
              </CardContent>
            </Card>
          </div>
        ) : summaryQuery.isError || !data ? (
          <Card>
            <CardContent className="py-12 text-center text-sm text-danger">
              {tLib('loadError')}
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-6">
            {tonightPick && (
              <Card className="border-accent-border bg-linear-to-r from-surface via-surface to-accent-soft/75">
                <CardContent className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
                  <div className="flex items-center gap-4">
                    <div className="w-14 shrink-0">
                      <MoviePoster
                        posterUrl={tonightPick.posterUrl}
                        title={tonightPick.title}
                        releaseYear={tonightPick.releaseYear}
                        compact
                      />
                    </div>
                    <div>
                      <Badge variant="blue">{t('tonightPick')}</Badge>
                      <h2 className="mt-1.5 font-display text-xl font-medium tracking-tight text-foreground">
                        {tonightPick.title}
                      </h2>
                      <p className="mt-0.5 text-sm text-muted">
                        {[
                          tonightPick.vietnameseTitle,
                          tonightPick.releaseYear,
                          tonightPick.copies[0]?.format,
                        ]
                          .filter(Boolean)
                          .join(' · ') || '—'}
                      </p>
                    </div>
                  </div>
                  <Link
                    href={`/library/${tonightPick.id}`}
                    className={buttonVariants({ variant: 'primary' })}
                  >
                    {tLib('viewDetails')}
                    <ArrowUpRight className="size-4" />
                  </Link>
                </CardContent>
              </Card>
            )}

            {isAdmin ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <StatCard
                  label={t('metricMovies')}
                  value={String(data.totalMovies)}
                  subtext={t('metricSubMovies')}
                  icon={<Film />}
                />
                <StatCard
                  label={t('metricCopies')}
                  value={String(data.totalCopies)}
                  subtext={t('metricSubFormats', { count: data.distinctFormatsCount })}
                  icon={<Disc3 />}
                />
                <StatCard
                  label={t('metricSpend')}
                  value={formatMoneyVnd(data.totalSpendVnd, locale)}
                  subtext={t('metricSubBatches', { count: data.totalBatches })}
                  icon={<Wallet />}
                />
                <StatCard
                  label={t('metricEnriched')}
                  value={`${enrichedPercent}%`}
                  subtext={t('metricSubEnriched', {
                    enriched: data.enrichedMoviesCount,
                    total: data.totalMovies,
                  })}
                  icon={<Sparkles />}
                />
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-3">
                <StatCard
                  label={t('metricMovies')}
                  value={String(data.totalMovies)}
                  subtext={t('metricSubMovies')}
                  icon={<Film />}
                />
                <StatCard
                  label={tNav('watchlist')}
                  value={String(data.watchlistCount)}
                  icon={<Bookmark />}
                />
                <StatCard
                  label={tNav('collections')}
                  value={String(data.collectionsCount)}
                  icon={<FolderKanban />}
                />
              </div>
            )}

            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-2">
                <CardTitle>{t('recentMoviesTitle')}</CardTitle>
                <Link
                  href="/library"
                  className={buttonVariants({ variant: 'secondary', size: 'sm' })}
                >
                  {t('viewLibrary')}
                  <ArrowUpRight className="size-3.5" />
                </Link>
              </CardHeader>
              <CardContent>
                {data.recentMovies.length === 0 ? (
                  <EmptyState title={t('emptyRecent')} />
                ) : (
                  <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-6">
                    {data.recentMovies.map((movie) => {
                      const copy = movie.copies[0];
                      return (
                        <Link
                          key={movie.id}
                          href={`/library/${movie.id}`}
                          className="group flex flex-col"
                        >
                          <div className="relative">
                            <MoviePoster
                              posterUrl={movie.posterUrl}
                              title={movie.title}
                              releaseYear={movie.releaseYear}
                              catalogNumber={copy?.catalogNumber}
                            />
                            {copy?.format && (
                              <span className="absolute top-2 left-2 rounded-small border border-border/80 bg-surface/92 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-foreground shadow-control">
                                {copy.format}
                              </span>
                            )}
                          </div>
                          <p className="mt-2 line-clamp-1 text-xs font-semibold text-foreground group-hover:text-accent-foreground">
                            {movie.title}
                          </p>
                          <p className="mt-0.5 font-mono text-[11px] text-muted">
                            {[movie.releaseYear, copy?.catalogNumber].filter(Boolean).join(' · ') ||
                              '—'}
                          </p>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>

            <div className={isAdmin ? 'grid gap-6 lg:grid-cols-[1.05fr_1.35fr]' : 'grid gap-6'}>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between gap-2">
                  <CardTitle>{t('formatChartTitle')}</CardTitle>
                  <Badge variant="cream">{data.totalCopies}</Badge>
                </CardHeader>
                <CardContent>
                  {data.formatBreakdown.length === 0 ? (
                    <p className="py-10 text-center text-sm text-muted">—</p>
                  ) : (
                    <BarChart
                      data={data.formatBreakdown.slice(0, 6).map((item) => ({
                        label: item.format,
                        value: item.count,
                      }))}
                    />
                  )}
                </CardContent>
              </Card>

              {isAdmin && (
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between gap-2">
                    <CardTitle>{t('recentPurchasesTitle')}</CardTitle>
                    <div className="flex items-center gap-3">
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={exporting}
                        onClick={() => void handleExport()}
                      >
                        <Download className="size-3.5" />
                        {tLib('exportXlsx')}
                      </Button>
                      <Link
                        href="/purchases"
                        className="inline-flex items-center gap-1 text-xs font-medium text-accent-foreground hover:underline"
                      >
                        {t('viewAll')}
                        <ArrowUpRight className="size-3.5" />
                      </Link>
                    </div>
                  </CardHeader>
                  <CardContent>
                    {data.recentPurchases.length === 0 ? (
                      <p className="py-10 text-center text-sm text-muted">—</p>
                    ) : (
                      <div className="space-y-2.5">
                        {data.recentPurchases.map((batch) => (
                          <Link
                            key={batch.id}
                            href={`/purchases/${batch.id}`}
                            className="flex items-center justify-between gap-3 rounded-control border border-border bg-warm/35 p-3 transition-colors hover:border-border-strong hover:bg-warm/60"
                          >
                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium text-foreground">
                                {batch.title}
                              </p>
                              <p className="mt-0.5 text-xs text-muted">
                                <Receipt className="mr-1 inline size-3" />
                                {formatShortDate(batch.purchasedAt, locale)} · {batch.copyCount}{' '}
                                discs
                              </p>
                            </div>
                            <span className="shrink-0 font-mono text-xs font-semibold">
                              {formatMoneyVnd(batch.totalPrice, locale)}
                            </span>
                          </Link>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        )}
      </AuthGate>
    </>
  );
}
