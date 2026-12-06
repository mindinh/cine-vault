'use client';

import type { ImportPreviewRowDto, TmdbCandidateDto, TmdbMovieDetailDto } from '@cine-vault/shared';
import { useState } from 'react';
import { AlertTriangle, Sparkles } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { MoviePoster } from '@/components/catalog/movie-poster';
import {
  Badge,
  Button,
  Checkbox,
  ProgressBar,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui';
import { fetchTmdbMovieDetails, matchTmdbBatch } from '@/lib/api/client';
import { useUiStore } from '@/stores/ui-store';

export interface EditableImportRow extends ImportPreviewRowDto {
  included: boolean;
  tmdbCandidates?: TmdbCandidateDto[];
  tmdbStatus?: 'exact' | 'ambiguous' | 'not_found';
}

type ReviewFilter = 'all' | 'warnings' | 'duplicates' | 'unenriched';

export function ImportReviewTable({
  rows,
  tmdbConfigured,
  onRowsChange,
}: {
  rows: EditableImportRow[];
  tmdbConfigured: boolean;
  onRowsChange: (next: EditableImportRow[]) => void;
}) {
  const t = useTranslations('imports');
  const locale = useLocale();
  const pushToast = useUiStore((s) => s.pushToast);

  const [filter, setFilter] = useState<ReviewFilter>('all');
  const [enrichProgress, setEnrichProgress] = useState<{ done: number; total: number } | null>(
    null,
  );
  const [selectingCandidateRow, setSelectingCandidateRow] = useState<number | null>(null);

  const warningCount = rows.filter((r) => r.parseWarnings.length > 0 || Boolean(r.error)).length;
  const duplicateCount = rows.filter(
    (r) => Boolean(r.matchedMovieId) || Boolean(r.duplicateCatalogWarning),
  ).length;
  const unenrichedCount = rows.filter((r) => r.included && !r.tmdbId).length;

  const visibleRows = rows.filter((r) => {
    if (filter === 'warnings') return r.parseWarnings.length > 0 || Boolean(r.error);
    if (filter === 'duplicates') {
      return Boolean(r.matchedMovieId) || Boolean(r.duplicateCatalogWarning);
    }
    if (filter === 'unenriched') return r.included && !r.tmdbId;
    return true;
  });

  function updateRow(rowNumber: number, patch: Partial<EditableImportRow>) {
    onRowsChange(rows.map((r) => (r.rowNumber === rowNumber ? { ...r, ...patch } : r)));
  }

  function applyTmdbDetail(row: EditableImportRow, detail: TmdbMovieDetailDto): EditableImportRow {
    return {
      ...row,
      tmdbId: detail.tmdbId,
      imdbId: detail.imdbId,
      posterUrl: detail.posterUrl,
      backdropUrl: detail.backdropUrl,
      tmdbRating: detail.tmdbRating,
      overview: detail.overview,
      genres: detail.genres,
      runtimeMinutes: detail.runtimeMinutes,
      director: detail.director,
      cast: detail.cast,
      originalTitle: row.originalTitle || detail.originalTitle,
      vietnameseTitle: row.vietnameseTitle || detail.vietnameseTitle,
      releaseYear: row.releaseYear ?? detail.releaseYear,
      tmdbStatus: 'exact',
      tmdbCandidates: undefined,
    };
  }

  async function handleBatchEnrich() {
    const targets = rows.filter((r) => r.included && r.title.trim() && !r.tmdbId);
    if (targets.length === 0) return;

    setEnrichProgress({ done: 0, total: targets.length });
    const updatedMap = new Map<number, EditableImportRow>();

    try {
      for (let i = 0; i < targets.length; i += 20) {
        const chunk = targets.slice(i, i + 20);
        const results = await matchTmdbBatch(
          chunk.map((r) => ({
            rowNumber: r.rowNumber,
            title: r.title,
            vietnameseTitle: r.vietnameseTitle,
            releaseYear: r.releaseYear,
          })),
          locale,
        );

        for (const res of results) {
          const base = rows.find((r) => r.rowNumber === res.rowNumber);
          if (!base) continue;
          if (res.status === 'exact' && res.selected) {
            updatedMap.set(res.rowNumber, applyTmdbDetail(base, res.selected));
          } else {
            updatedMap.set(res.rowNumber, {
              ...base,
              tmdbStatus: res.status,
              tmdbCandidates: res.candidates,
            });
          }
        }
        setEnrichProgress({
          done: Math.min(i + chunk.length, targets.length),
          total: targets.length,
        });
      }

      onRowsChange(rows.map((r) => updatedMap.get(r.rowNumber) ?? r));
    } catch (err) {
      pushToast({
        tone: 'error',
        title: err instanceof Error ? err.message : 'TMDB enrichment failed',
      });
    } finally {
      setEnrichProgress(null);
    }
  }

  async function handlePickCandidate(rowNumber: number, tmdbId: number) {
    setSelectingCandidateRow(rowNumber);
    try {
      const detail = await fetchTmdbMovieDetails(tmdbId, locale);
      const target = rows.find((r) => r.rowNumber === rowNumber);
      if (target) {
        updateRow(rowNumber, applyTmdbDetail(target, detail));
      }
    } catch (err) {
      pushToast({
        tone: 'error',
        title: err instanceof Error ? err.message : 'Could not fetch TMDB movie details',
      });
    } finally {
      setSelectingCandidateRow(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { key: 'all', label: t('filterAll', { count: rows.length }) },
              { key: 'warnings', label: t('filterWarnings', { count: warningCount }) },
              { key: 'duplicates', label: t('filterDuplicates', { count: duplicateCount }) },
              { key: 'unenriched', label: t('filterUnenriched', { count: unenrichedCount }) },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key)}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                filter === tab.key
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-border bg-warm/45 text-muted hover:text-foreground'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {tmdbConfigured && (
          <Button
            type="button"
            variant="secondary"
            disabled={Boolean(enrichProgress) || unenrichedCount === 0}
            onClick={() => void handleBatchEnrich()}
          >
            <Sparkles className="size-4" />
            {t('enrichBatchButton')}
          </Button>
        )}
      </div>

      {enrichProgress && (
        <div className="space-y-1.5 rounded-panel border border-accent-border bg-accent-soft/45 p-3">
          <div className="flex justify-between text-xs font-medium">
            <span>
              {t('enrichBatchProgress', {
                done: enrichProgress.done,
                total: enrichProgress.total,
              })}
            </span>
            <span className="font-mono">
              {Math.round((enrichProgress.done / Math.max(enrichProgress.total, 1)) * 100)}%
            </span>
          </div>
          <ProgressBar value={enrichProgress.done} max={enrichProgress.total} />
        </div>
      )}

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-10" />
            <TableHead className="w-10">#</TableHead>
            <TableHead>Catalog #</TableHead>
            <TableHead>Movie &amp; Vietnamese Title</TableHead>
            <TableHead>Year</TableHead>
            <TableHead>Format</TableHead>
            <TableHead>Audio / Spec</TableHead>
            <TableHead>Price</TableHead>
            <TableHead>TMDB / Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {visibleRows.slice(0, 100).map((row) => (
            <TableRow key={row.rowNumber} className={!row.included ? 'opacity-50' : undefined}>
              <TableCell>
                <Checkbox
                  label=""
                  aria-label={`Include row ${row.rowNumber}`}
                  checked={row.included}
                  onCheckedChange={(checked) =>
                    updateRow(row.rowNumber, { included: Boolean(checked) })
                  }
                />
              </TableCell>
              <TableCell className="font-mono text-xs text-muted">{row.rowNumber}</TableCell>
              <TableCell className="w-24">
                <input
                  type="text"
                  aria-label={`Catalog # row ${row.rowNumber}`}
                  value={row.catalogNumber ?? ''}
                  onChange={(e) =>
                    updateRow(row.rowNumber, { catalogNumber: e.target.value || null })
                  }
                  className="h-7 w-20 rounded-small border border-border bg-surface px-2 font-mono text-xs focus:border-primary focus:outline-none"
                />
              </TableCell>
              <TableCell className="min-w-60 space-y-1">
                <input
                  type="text"
                  aria-label={`Title row ${row.rowNumber}`}
                  value={row.title}
                  onChange={(e) =>
                    updateRow(row.rowNumber, {
                      title: e.target.value,
                      error: e.target.value.trim() ? null : 'Missing movie title',
                    })
                  }
                  className="h-7 w-full rounded-small border border-border bg-surface px-2 text-xs font-medium focus:border-primary focus:outline-none"
                />
                <input
                  type="text"
                  aria-label={`Vietnamese title row ${row.rowNumber}`}
                  value={row.vietnameseTitle ?? ''}
                  placeholder="Vietnamese title…"
                  onChange={(e) =>
                    updateRow(row.rowNumber, { vietnameseTitle: e.target.value || null })
                  }
                  className="h-7 w-full rounded-small border border-border/70 bg-warm/30 px-2 text-xs text-muted focus:border-primary focus:bg-surface focus:text-foreground focus:outline-none"
                />
              </TableCell>
              <TableCell className="w-20">
                <input
                  type="number"
                  aria-label={`Year row ${row.rowNumber}`}
                  value={row.releaseYear ?? ''}
                  onChange={(e) => {
                    const num = Number.parseInt(e.target.value, 10);
                    updateRow(row.rowNumber, {
                      releaseYear: Number.isFinite(num) ? num : null,
                    });
                  }}
                  className="h-7 w-16 rounded-small border border-border bg-surface px-2 font-mono text-xs focus:border-primary focus:outline-none"
                />
              </TableCell>
              <TableCell className="w-28">
                <input
                  type="text"
                  aria-label={`Format row ${row.rowNumber}`}
                  value={row.format ?? ''}
                  onChange={(e) => updateRow(row.rowNumber, { format: e.target.value || null })}
                  className="h-7 w-24 rounded-small border border-border bg-surface px-2 font-mono text-xs focus:border-primary focus:outline-none"
                />
              </TableCell>
              <TableCell className="w-40">
                <input
                  type="text"
                  aria-label={`Audio row ${row.rowNumber}`}
                  value={row.audioSpec ?? ''}
                  onChange={(e) => updateRow(row.rowNumber, { audioSpec: e.target.value || null })}
                  className="h-7 w-36 rounded-small border border-border bg-surface px-2 font-mono text-xs focus:border-primary focus:outline-none"
                />
              </TableCell>
              <TableCell className="w-28">
                <input
                  type="number"
                  aria-label={`Price row ${row.rowNumber}`}
                  value={row.price ?? ''}
                  onChange={(e) => {
                    const num = Number.parseInt(e.target.value, 10);
                    updateRow(row.rowNumber, {
                      price: Number.isFinite(num) ? num : null,
                    });
                  }}
                  className="h-7 w-24 rounded-small border border-border bg-surface px-2 font-mono text-xs focus:border-primary focus:outline-none"
                />
              </TableCell>
              <TableCell className="min-w-44 space-y-1.5">
                <div className="flex flex-wrap items-center gap-1">
                  {row.error ? (
                    <Badge variant="danger">{row.error}</Badge>
                  ) : row.matchedMovieId ? (
                    <Badge variant="blue">{t('statusMatchedMovie')}</Badge>
                  ) : (
                    <Badge variant="success">{t('statusNewMovie')}</Badge>
                  )}
                  {row.duplicateCatalogWarning && (
                    <Badge
                      variant="warning"
                      title={`Catalog # ${row.duplicateCatalogWarning} already exists`}
                    >
                      <AlertTriangle className="size-3" />
                      Dup #
                    </Badge>
                  )}
                </div>

                {row.tmdbId ? (
                  <div className="flex items-center gap-2">
                    <div className="w-6 shrink-0">
                      <MoviePoster posterUrl={row.posterUrl} title={row.title} compact />
                    </div>
                    <Badge variant="blue" className="font-mono text-[10px]">
                      TMDB #{row.tmdbId}
                    </Badge>
                  </div>
                ) : row.tmdbCandidates && row.tmdbCandidates.length > 0 ? (
                  <select
                    aria-label={`Pick TMDB candidate for row ${row.rowNumber}`}
                    disabled={selectingCandidateRow === row.rowNumber}
                    defaultValue=""
                    onChange={(e) => {
                      const val = Number.parseInt(e.target.value, 10);
                      if (Number.isFinite(val)) void handlePickCandidate(row.rowNumber, val);
                    }}
                    className="h-7 w-full rounded-small border border-warning-border bg-warning-soft px-1.5 text-[11px] text-foreground"
                  >
                    <option value="">Choose TMDB match ({row.tmdbCandidates.length})…</option>
                    {row.tmdbCandidates.map((cand) => (
                      <option key={cand.tmdbId} value={cand.tmdbId}>
                        {cand.title} {cand.releaseYear ? `(${cand.releaseYear})` : ''}
                      </option>
                    ))}
                  </select>
                ) : row.tmdbStatus === 'not_found' ? (
                  <span className="text-[11px] text-muted">TMDB: no match</span>
                ) : null}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
