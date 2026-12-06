'use client';

import type { MovieItemDto, TmdbCandidateDto } from '@cine-vault/shared';
import { type FormEvent, useState } from 'react';
import { Check, Search, Sparkles, Star } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { MoviePoster } from '@/components/catalog/movie-poster';
import { Badge, Button, Checkbox, Dialog, Input, NumberInput } from '@/components/ui';
import { useTmdbMutations, useTmdbSearchQuery } from '@/hooks/use-movies';

function TmdbMatchContent({
  movie,
  selectedCandidate,
  overwrite,
  onSelectCandidate,
  onOverwriteChange,
}: {
  movie: MovieItemDto;
  selectedCandidate: TmdbCandidateDto | null;
  overwrite: boolean;
  onSelectCandidate: (candidate: TmdbCandidateDto | null) => void;
  onOverwriteChange: (next: boolean) => void;
}) {
  const t = useTranslations('tmdb');
  const [queryInput, setQueryInput] = useState(movie.title);
  const [yearInput, setYearInput] = useState(movie.releaseYear ? String(movie.releaseYear) : '');
  const [submittedQuery, setSubmittedQuery] = useState(movie.title);
  const [submittedYear, setSubmittedYear] = useState<number | undefined>(
    movie.releaseYear ?? undefined,
  );

  const searchQuery = useTmdbSearchQuery(submittedQuery, submittedYear, Boolean(submittedQuery));

  function handleSearch(e: FormEvent) {
    e.preventDefault();
    const parsedYear = yearInput.trim() ? Number.parseInt(yearInput.trim(), 10) : undefined;
    setSubmittedQuery(queryInput.trim());
    setSubmittedYear(parsedYear && Number.isFinite(parsedYear) ? parsedYear : undefined);
    onSelectCandidate(null);
  }

  const candidates = searchQuery.data ?? [];

  return (
    <div className="space-y-4">
      <form
        onSubmit={handleSearch}
        className="grid gap-3 sm:grid-cols-[1fr_7rem_auto] sm:items-end"
      >
        <Input
          label={t('searchQueryLabel')}
          value={queryInput}
          onChange={(e) => setQueryInput(e.target.value)}
          placeholder="Other Mommy"
        />
        <NumberInput
          label={t('searchYearLabel')}
          maxLength={4}
          value={yearInput}
          onValueChange={setYearInput}
          placeholder="2026"
        />
        <Button
          type="submit"
          variant="secondary"
          disabled={!queryInput.trim() || searchQuery.isFetching}
        >
          <Search className="size-4" />
          {t('searchButton')}
        </Button>
      </form>

      <div className="max-h-80 space-y-2 overflow-y-auto pr-1">
        {searchQuery.isLoading || searchQuery.isFetching ? (
          <p className="py-8 text-center text-sm text-muted">{t('searching')}</p>
        ) : searchQuery.isError ? (
          <p className="rounded-control border border-danger-border bg-danger-soft px-3 py-2 text-xs text-danger">
            {searchQuery.error instanceof Error ? searchQuery.error.message : t('searchError')}
          </p>
        ) : candidates.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted">{t('noResults')}</p>
        ) : (
          candidates.map((cand) => {
            const isSelected = selectedCandidate?.tmdbId === cand.tmdbId;
            return (
              <button
                key={cand.tmdbId}
                type="button"
                onClick={() => onSelectCandidate(cand)}
                className={`flex w-full items-start gap-3 rounded-panel border p-3 text-left transition-colors ${
                  isSelected
                    ? 'border-primary bg-accent-soft/75'
                    : 'border-border bg-surface hover:border-border-strong hover:bg-warm/40'
                }`}
              >
                <div className="w-12 shrink-0">
                  <MoviePoster
                    posterUrl={cand.posterUrl}
                    title={cand.title}
                    releaseYear={cand.releaseYear}
                    compact
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-foreground">{cand.title}</span>
                    {cand.releaseYear && (
                      <Badge variant="cream" className="font-mono">
                        {cand.releaseYear}
                      </Badge>
                    )}
                    {cand.tmdbRating && (
                      <Badge variant="blue" className="font-mono">
                        <Star className="size-3" />
                        {cand.tmdbRating}
                      </Badge>
                    )}
                    {isSelected && <Check className="ml-auto size-4 text-primary" />}
                  </div>
                  {cand.originalTitle && cand.originalTitle !== cand.title && (
                    <p className="mt-0.5 text-xs text-muted">{cand.originalTitle}</p>
                  )}
                  {cand.overview && (
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted">
                      {cand.overview}
                    </p>
                  )}
                </div>
              </button>
            );
          })
        )}
      </div>

      <div className="border-t border-border pt-3">
        <Checkbox
          label={t('overwriteLabel')}
          checked={overwrite}
          onCheckedChange={(checked) => onOverwriteChange(Boolean(checked))}
        />
      </div>
    </div>
  );
}

export function TmdbMatchDialog({
  open,
  movie,
  onOpenChange,
  onEnriched,
}: {
  open: boolean;
  movie: MovieItemDto | null;
  onOpenChange: (open: boolean) => void;
  onEnriched?: (updated: MovieItemDto) => void;
}) {
  const t = useTranslations('tmdb');
  const tCommon = useTranslations('common');
  const { enrichMutation } = useTmdbMutations();

  const [selectedCandidate, setSelectedCandidate] = useState<TmdbCandidateDto | null>(null);
  const [overwrite, setOverwrite] = useState(false);

  async function handleApply() {
    if (!movie || !selectedCandidate) return;
    const updated = await enrichMutation.mutateAsync({
      movieId: movie.id,
      tmdbId: selectedCandidate.tmdbId,
      overwrite,
    });
    onEnriched?.(updated);
    onOpenChange(false);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) {
          setSelectedCandidate(null);
          setOverwrite(false);
        }
        onOpenChange(nextOpen);
      }}
      title={t('dialogTitle')}
      description={movie ? t('dialogDescription', { title: movie.title }) : undefined}
      className="max-w-2xl"
      footer={
        <>
          <Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>
            {tCommon('cancel')}
          </Button>
          <Button
            type="button"
            variant="primary"
            disabled={!selectedCandidate || enrichMutation.isPending}
            onClick={() => void handleApply()}
          >
            <Sparkles className="size-4" />
            {enrichMutation.isPending ? t('applying') : t('applyButton')}
          </Button>
        </>
      }
    >
      {open && movie && (
        <TmdbMatchContent
          key={movie.id}
          movie={movie}
          selectedCandidate={selectedCandidate}
          overwrite={overwrite}
          onSelectCandidate={setSelectedCandidate}
          onOverwriteChange={setOverwrite}
        />
      )}
    </Dialog>
  );
}
