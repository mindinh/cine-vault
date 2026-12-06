'use client';

import Link from 'next/link';
import type { CollectionDto } from '@cine-vault/shared';
import { type FormEvent, useState } from 'react';
import { FolderKanban, Plus, Trash2, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { AuthGate } from '@/components/auth-gate';
import { PageHeader } from '@/components/layout/page-header';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardGridSkeleton,
  CardHeader,
  CardTitle,
  ConfirmDialog,
  Dialog,
  EmptyState,
  Input,
  Select,
  Textarea,
} from '@/components/ui';
import { DiscoverNav } from '@/features/discover/discover-nav';
import { useAuth } from '@/hooks/use-auth';
import { useCollectionMutations, useCollectionsQuery } from '@/hooks/use-catalog';
import { useMoviesQuery } from '@/hooks/use-movies';

export function CollectionsScreen() {
  const t = useTranslations('discover');
  const tCommon = useTranslations('common');
  const { isAuthenticated, isAdmin } = useAuth();

  const collectionsQuery = useCollectionsQuery(isAuthenticated);
  const moviesQuery = useMoviesQuery({ limit: 100, page: 1 }, isAuthenticated && isAdmin);
  const { createMutation, addMovieMutation, removeMovieMutation, deleteMutation } =
    useCollectionMutations();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [deletingCollection, setDeletingCollection] = useState<CollectionDto | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [selectedMovieByCol, setSelectedMovieByCol] = useState<Record<string, string>>({});

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    await createMutation.mutateAsync({
      name: name.trim(),
      description: description.trim() || undefined,
    });
    setDialogOpen(false);
    setName('');
    setDescription('');
  }

  const collections = collectionsQuery.data ?? [];
  const allMovies = moviesQuery.data?.items ?? [];

  return (
    <>
      <PageHeader
        eyebrow={t('overview')}
        title={t('collectionsTitle')}
        description={t('collectionsDescription')}
        actions={
          isAuthenticated && isAdmin ? (
            <Button variant="primary" shape="pill" onClick={() => setDialogOpen(true)}>
              <Plus className="size-4" />
              {t('newCollection')}
            </Button>
          ) : undefined
        }
      />
      <DiscoverNav />

      <AuthGate>
        {collectionsQuery.isLoading ? (
          <CardGridSkeleton count={4} />
        ) : collections.length === 0 ? (
          <Card>
            <CardContent>
              <EmptyState
                title={t('emptyCollections')}
                action={
                  isAdmin ? (
                    <Button variant="primary" shape="pill" onClick={() => setDialogOpen(true)}>
                      <Plus className="size-4" />
                      {t('newCollection')}
                    </Button>
                  ) : undefined
                }
              />
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-5 lg:grid-cols-2">
            {collections.map((col) => (
              <Card key={col.id} className="flex flex-col justify-between">
                <div>
                  <CardHeader className="flex flex-row items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <FolderKanban className="size-4 shrink-0 text-accent-foreground" />
                        <CardTitle className="truncate">{col.name}</CardTitle>
                        <Badge variant="cream">{col.movieCount}</Badge>
                      </div>
                      {col.description && (
                        <p className="mt-1.5 text-xs leading-relaxed text-muted">
                          {col.description}
                        </p>
                      )}
                    </div>
                    {isAdmin && (
                      <Button
                        variant="ghost"
                        size="icon"
                        disabled={deleteMutation.isPending}
                        onClick={() => setDeletingCollection(col)}
                        className="text-danger hover:bg-danger-soft hover:text-danger"
                        aria-label={`${tCommon('delete')} ${col.name}`}
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    )}
                  </CardHeader>

                  <CardContent className="space-y-4">
                    {col.movies.length === 0 ? (
                      <p className="text-xs text-muted">—</p>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {col.movies.map((movie) => (
                          <span
                            key={movie.id}
                            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-warm/60 px-3 py-1 text-xs"
                          >
                            <Link
                              href={`/library/${movie.id}`}
                              className="font-medium hover:text-accent-foreground"
                            >
                              {movie.title}
                            </Link>
                            {isAdmin && (
                              <button
                                type="button"
                                aria-label={`Remove ${movie.title}`}
                                onClick={() =>
                                  removeMovieMutation.mutate({
                                    collectionId: col.id,
                                    movieId: movie.id,
                                  })
                                }
                                className="rounded-full text-muted hover:text-danger"
                              >
                                <X className="size-3" />
                              </button>
                            )}
                          </span>
                        ))}
                      </div>
                    )}

                    {isAdmin && allMovies.length > 0 && (
                      <div className="flex items-end gap-2 border-t border-border pt-3">
                        <div className="flex-1">
                          <Select
                            label={t('addMovieToCollection')}
                            value={selectedMovieByCol[col.id] || '__pick__'}
                            onValueChange={(value) =>
                              setSelectedMovieByCol((prev) => ({
                                ...prev,
                                [col.id]: value === '__pick__' ? '' : value,
                              }))
                            }
                            options={[
                              { value: '__pick__', label: '— Select movie —' },
                              ...allMovies.map((m) => ({
                                value: m.id,
                                label: m.releaseYear ? `${m.title} (${m.releaseYear})` : m.title,
                              })),
                            ]}
                          />
                        </div>
                        <Button
                          variant="secondary"
                          size="sm"
                          shape="pill"
                          disabled={!selectedMovieByCol[col.id] || addMovieMutation.isPending}
                          onClick={async () => {
                            const mId = selectedMovieByCol[col.id];
                            if (!mId) return;
                            await addMovieMutation.mutateAsync({
                              collectionId: col.id,
                              movieId: mId,
                            });
                            setSelectedMovieByCol((prev) => ({ ...prev, [col.id]: '' }));
                          }}
                        >
                          <Plus className="size-3.5" />
                          {t('addMovieToCollection')}
                        </Button>
                      </div>
                    )}
                  </CardContent>
                </div>
              </Card>
            ))}
          </div>
        )}

        <Dialog
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          title={t('newCollection')}
          footer={
            <>
              <Button type="button" variant="secondary" onClick={() => setDialogOpen(false)}>
                {tCommon('cancel')}
              </Button>
              <Button
                type="submit"
                form="new-collection-form"
                variant="primary"
                shape="pill"
                disabled={createMutation.isPending}
              >
                {createMutation.isPending ? tCommon('saving') : tCommon('save')}
              </Button>
            </>
          }
        >
          <form id="new-collection-form" onSubmit={handleCreate} className="space-y-4">
            <Input
              label={t('collectionName')}
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <Textarea
              label={t('collectionDescription')}
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </form>
        </Dialog>

        <ConfirmDialog
          open={Boolean(deletingCollection)}
          onOpenChange={(open) => {
            if (!open) setDeletingCollection(null);
          }}
          title={t('confirmDeleteCollectionTitle')}
          description={t('confirmDeleteCollectionDescription', {
            name: deletingCollection?.name ?? '',
          })}
          confirmLabel={deleteMutation.isPending ? tCommon('deleting') : tCommon('delete')}
          cancelLabel={tCommon('cancel')}
          loading={deleteMutation.isPending}
          onConfirm={async () => {
            if (!deletingCollection) return;
            await deleteMutation.mutateAsync(deletingCollection.id);
            setDeletingCollection(null);
          }}
        />
      </AuthGate>
    </>
  );
}
