'use client';

import Link from 'next/link';
import { type FormEvent, useState } from 'react';
import { Bookmark, Plus, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { AuthGate } from '@/components/auth-gate';
import { PageHeader } from '@/components/layout/page-header';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardGridSkeleton,
  Dialog,
  EmptyState,
  Input,
  Select,
} from '@/components/ui';
import { DiscoverNav } from '@/features/discover/discover-nav';
import { useAuth } from '@/hooks/use-auth';
import { useWatchlistMutations, useWatchlistQuery } from '@/hooks/use-catalog';
import { useMoviesQuery } from '@/hooks/use-movies';

export function WatchlistScreen() {
  const t = useTranslations('discover');
  const tLib = useTranslations('library');
  const tCommon = useTranslations('common');
  const { isAuthenticated, isAdmin } = useAuth();

  const watchlistQuery = useWatchlistQuery(isAuthenticated);
  const moviesQuery = useMoviesQuery({ limit: 100, page: 1 }, isAuthenticated && isAdmin);
  const { addMutation, removeMutation } = useWatchlistMutations();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [movieId, setMovieId] = useState('');
  const [priority, setPriority] = useState('medium');
  const [notes, setNotes] = useState('');

  async function handleAdd(e: FormEvent) {
    e.preventDefault();
    if (!movieId) return;
    await addMutation.mutateAsync({
      movieId,
      priority,
      notes: notes.trim() || undefined,
    });
    setDialogOpen(false);
    setMovieId('');
    setPriority('medium');
    setNotes('');
  }

  const items = watchlistQuery.data ?? [];
  const availableMovies = moviesQuery.data?.items ?? [];

  return (
    <>
      <PageHeader
        eyebrow={t('overview')}
        title={t('watchlistTitle')}
        description={t('watchlistDescription')}
        actions={
          isAuthenticated && isAdmin ? (
            <Button variant="primary" shape="pill" onClick={() => setDialogOpen(true)}>
              <Plus className="size-4" />
              {t('addWatchlistMovie')}
            </Button>
          ) : undefined
        }
      />
      <DiscoverNav />

      <AuthGate>
        {watchlistQuery.isLoading ? (
          <CardGridSkeleton count={6} />
        ) : items.length === 0 ? (
          <Card>
            <CardContent>
              <EmptyState
                title={t('emptyWatchlist')}
                action={
                  isAdmin ? (
                    <Button variant="primary" shape="pill" onClick={() => setDialogOpen(true)}>
                      <Plus className="size-4" />
                      {t('addWatchlistMovie')}
                    </Button>
                  ) : undefined
                }
              />
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => (
              <Card key={item.id} className="flex flex-col justify-between p-5">
                <div>
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <Bookmark className="size-4 text-accent-foreground" />
                    <Badge
                      variant={
                        item.priority === 'high'
                          ? 'danger'
                          : item.priority === 'medium'
                            ? 'blue'
                            : 'cream'
                      }
                    >
                      {item.priority}
                    </Badge>
                  </div>
                  <Link
                    href={`/library/${item.movie.id}`}
                    className="text-base font-semibold hover:text-accent-foreground"
                  >
                    {item.movie.title}
                  </Link>
                  {item.movie.vietnameseTitle && (
                    <p className="mt-0.5 text-xs text-muted">{item.movie.vietnameseTitle}</p>
                  )}
                  {item.notes && (
                    <p className="mt-3 text-xs leading-relaxed text-muted">{item.notes}</p>
                  )}
                </div>

                {isAdmin && (
                  <div className="mt-4 flex justify-end border-t border-border pt-3">
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={removeMutation.isPending}
                      onClick={() => removeMutation.mutate(item.id)}
                      className="text-danger hover:bg-danger-soft hover:text-danger"
                    >
                      <Trash2 className="size-3.5" />
                      {tCommon('delete')}
                    </Button>
                  </div>
                )}
              </Card>
            ))}
          </div>
        )}

        <Dialog
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          title={t('addWatchlistMovie')}
          footer={
            <>
              <Button type="button" variant="secondary" onClick={() => setDialogOpen(false)}>
                {tCommon('cancel')}
              </Button>
              <Button
                type="submit"
                form="add-watchlist-form"
                variant="primary"
                shape="pill"
                disabled={!movieId || addMutation.isPending}
              >
                {addMutation.isPending ? tCommon('saving') : tCommon('save')}
              </Button>
            </>
          }
        >
          <form id="add-watchlist-form" onSubmit={handleAdd} className="space-y-4">
            <Select
              label={tLib('colMovie')}
              value={movieId || '__pick__'}
              onValueChange={(v) => setMovieId(v === '__pick__' ? '' : v)}
              options={[
                { value: '__pick__', label: '— Select a movie —' },
                ...availableMovies.map((m) => ({
                  value: m.id,
                  label: m.releaseYear ? `${m.title} (${m.releaseYear})` : m.title,
                })),
              ]}
            />
            <Select
              label={t('priorityLabel')}
              value={priority}
              onValueChange={setPriority}
              options={[
                { value: 'high', label: t('priorityHigh') },
                { value: 'medium', label: t('priorityMedium') },
                { value: 'low', label: t('priorityLow') },
              ]}
            />
            <Input
              label={t('notesLabel')}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </form>
        </Dialog>
      </AuthGate>
    </>
  );
}
