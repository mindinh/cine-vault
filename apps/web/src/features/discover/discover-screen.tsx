'use client';

import Link from 'next/link';
import type { MovieItemDto } from '@cine-vault/shared';
import { useState } from 'react';
import { ArrowUpRight, Bookmark, Film, FolderKanban, Shuffle } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { AuthGate } from '@/components/auth-gate';
import { PageHeader } from '@/components/layout/page-header';
import {
  Badge,
  Button,
  buttonVariants,
  Card,
  CardContent,
  CardGridSkeleton,
} from '@/components/ui';
import { DiscoverNav } from '@/features/discover/discover-nav';
import { useAuth } from '@/hooks/use-auth';
import { useCollectionsQuery, useWatchlistQuery } from '@/hooks/use-catalog';
import { useMovieMutations, useMoviesQuery } from '@/hooks/use-movies';
import { useUiStore } from '@/stores/ui-store';

export function DiscoverScreen() {
  const t = useTranslations('discover');
  const tLib = useTranslations('library');
  const pushToast = useUiStore((s) => s.pushToast);
  const { isAuthenticated } = useAuth();

  const [picked, setPicked] = useState<MovieItemDto | null>(null);
  const { randomMutation } = useMovieMutations();
  const watchlistQuery = useWatchlistQuery(isAuthenticated);
  const collectionsQuery = useCollectionsQuery(isAuthenticated);
  const recentQuery = useMoviesQuery({ limit: 6, page: 1 }, isAuthenticated);

  async function handleSurprise() {
    const res = await randomMutation.mutateAsync(undefined);
    if (!res.movie) {
      pushToast({ tone: 'info', title: tLib('randomEmpty') });
      return;
    }
    setPicked(res.movie);
  }

  return (
    <>
      <PageHeader
        eyebrow={t('overview')}
        title={t('discoverTitle')}
        description={t('discoverDescription')}
      />
      <DiscoverNav />

      <AuthGate>
        <div className="space-y-6">
          <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
            <Card className="overflow-hidden border-accent-border bg-linear-to-br from-surface via-surface to-accent-soft/60">
              <CardContent className="flex flex-col justify-between gap-4 p-6 sm:flex-row sm:items-center">
                <div>
                  <h2 className="text-lg font-semibold tracking-tight">{t('surpriseMe')}</h2>
                  <p className="mt-1 text-sm text-muted">{t('surpriseSubtitle')}</p>
                  {picked && (
                    <div className="mt-4 rounded-control border border-border bg-surface p-3.5 shadow-xs">
                      <Link
                        href={`/library/${picked.id}`}
                        className="font-semibold text-foreground hover:text-accent-foreground"
                      >
                        {picked.title}
                      </Link>
                      <p className="mt-0.5 text-xs text-muted">
                        {[picked.vietnameseTitle, picked.releaseYear].filter(Boolean).join(' · ') ||
                          '—'}
                      </p>
                    </div>
                  )}
                </div>
                <Button
                  variant="primary"
                  shape="pill"
                  onClick={() => void handleSurprise()}
                  disabled={randomMutation.isPending}
                >
                  <Shuffle className="size-4" />
                  {t('surpriseMe')}
                </Button>
              </CardContent>
            </Card>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
              <Link
                href="/watchlist"
                className="flex items-center justify-between rounded-panel border border-border bg-surface p-5 shadow-panel transition-colors hover:border-border-strong"
              >
                <div className="flex items-center gap-3">
                  <div className="flex size-10 items-center justify-center rounded-control border border-border bg-warm/60 text-foreground">
                    <Bookmark className="size-5" />
                  </div>
                  <div>
                    <p className="font-semibold">{t('watchlist')}</p>
                    <p className="text-xs text-muted">{watchlistQuery.data?.length ?? 0} films</p>
                  </div>
                </div>
                <ArrowUpRight className="size-4 text-muted" />
              </Link>

              <Link
                href="/collections"
                className="flex items-center justify-between rounded-panel border border-border bg-surface p-5 shadow-panel transition-colors hover:border-border-strong"
              >
                <div className="flex items-center gap-3">
                  <div className="flex size-10 items-center justify-center rounded-control border border-border bg-warm/60 text-foreground">
                    <FolderKanban className="size-5" />
                  </div>
                  <div>
                    <p className="font-semibold">{t('collections')}</p>
                    <p className="text-xs text-muted">
                      {collectionsQuery.data?.length ?? 0} shelves
                    </p>
                  </div>
                </div>
                <ArrowUpRight className="size-4 text-muted" />
              </Link>
            </div>
          </div>

          {recentQuery.isLoading ? (
            <CardGridSkeleton count={6} />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {(recentQuery.data?.items ?? []).map((movie) => (
                <Link
                  key={movie.id}
                  href={`/library/${movie.id}`}
                  className="group rounded-panel border border-border bg-surface p-5 shadow-panel transition-all hover:border-border-strong"
                >
                  <div className="mb-3 flex items-center justify-between">
                    <Film className="size-4 text-foreground" />
                    {movie.copies[0]?.format && (
                      <Badge variant="blue" className="font-mono">
                        {movie.copies[0].format}
                      </Badge>
                    )}
                  </div>
                  <p className="font-semibold group-hover:text-accent-foreground">{movie.title}</p>
                  <p className="mt-1 text-xs text-muted">
                    {[movie.vietnameseTitle, movie.releaseYear].filter(Boolean).join(' · ') || '—'}
                  </p>
                </Link>
              ))}
            </div>
          )}

          <div className="flex justify-end">
            <Link
              href="/library"
              className={buttonVariants({ variant: 'secondary', shape: 'pill' })}
            >
              {tLib('title')}
              <ArrowUpRight className="size-4" />
            </Link>
          </div>
        </div>
      </AuthGate>
    </>
  );
}
