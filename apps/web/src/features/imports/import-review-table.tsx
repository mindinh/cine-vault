'use client';

import type { ImportPreviewRowDto, TmdbCandidateDto, TmdbMovieDetailDto } from '@cine-vault/shared';
import { useMemo, useRef, useState } from 'react';
import { AlertTriangle, ChevronDown, Layers, Sparkles, Square } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { MoviePoster } from '@/components/catalog/movie-poster';
import {
  Badge,
  Button,
  Checkbox,
  Input,
  NumberInput,
  Pagination,
  ProgressBar,
  SearchInput,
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
type EnrichScope = 'page' | 'next100' | 'all';
type BulkScope = 'included' | 'all' | 'visible';

function formatSequentialCode(seed: string, offset: number): string {
  const match = seed.match(/^(.*?)(\d+)$/);
  if (match && match[2]) {
    const prefix = match[1] ?? '';
    const num = Number.parseInt(match[2], 10);
    const next = String(num + offset).padStart(match[2].length, '0');
    return `${prefix}${next}`;
  }
  return `${seed}${offset + 1}`;
}

function normalizeDedupKey(title: string, year?: number | null): string {
  const norm = title
    .toLowerCase()
    .replace(/đ/g, 'd')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
  return `${norm}::${year ?? ''}`;
}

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
  const [searchText, setSearchText] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(50);
  const [enrichScope, setEnrichScope] = useState<EnrichScope>('page');
  const [totalTmdbReqs, setTotalTmdbReqs] = useState(0);
  const [enrichProgress, setEnrichProgress] = useState<{
    done: number;
    total: number;
    reqs: number;
    exact: number;
    ambiguous: number;
    notFound: number;
  } | null>(null);
  const [selectingCandidateRow, setSelectingCandidateRow] = useState<number | null>(null);
  const stopEnrichRef = useRef(false);

  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkScope, setBulkScope] = useState<BulkScope>('included');
  const [bulkHomeCode, setBulkHomeCode] = useState('');
  const [bulkAutoNumber, setBulkAutoNumber] = useState(true);
  const [bulkFormat, setBulkFormat] = useState('');
  const [bulkAudioSpec, setBulkAudioSpec] = useState('');
  const [bulkEdition, setBulkEdition] = useState('');
  const [bulkPrice, setBulkPrice] = useState('');
  const [bulkYear, setBulkYear] = useState('');
  const [bulkNotes, setBulkNotes] = useState('');

  const includedCount = rows.filter((r) => r.included && r.title.trim()).length;
  const warningCount = rows.filter((r) => r.parseWarnings.length > 0 || Boolean(r.error)).length;
  const duplicateCount = rows.filter(
    (r) => Boolean(r.matchedMovieId) || Boolean(r.duplicateCatalogWarning),
  ).length;
  const enrichedCount = rows.filter((r) => Boolean(r.tmdbId)).length;
  const unenrichedCount = rows.filter((r) => r.included && !r.tmdbId).length;

  const visibleRows = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return rows.filter((r) => {
      if (filter === 'warnings' && r.parseWarnings.length === 0 && !r.error) return false;
      if (filter === 'duplicates' && !r.matchedMovieId && !r.duplicateCatalogWarning) return false;
      if (filter === 'unenriched' && (!r.included || Boolean(r.tmdbId))) return false;
      if (q) {
        const hay = [r.homeCode, r.catalogNumber, r.title, r.vietnameseTitle, r.format, r.audioSpec]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [rows, filter, searchText]);

  const totalPages = Math.max(1, Math.ceil(visibleRows.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedRows = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return visibleRows.slice(start, start + pageSize);
  }, [visibleRows, safePage, pageSize]);

  const scopeTargets = useMemo(() => {
    if (enrichScope === 'page') {
      return pagedRows.filter((r) => r.included && r.title.trim() && !r.tmdbId);
    }
    const allUnenriched = rows.filter((r) => r.included && r.title.trim() && !r.tmdbId);
    if (enrichScope === 'next100') {
      return allUnenriched.slice(0, 100);
    }
    return allUnenriched;
  }, [enrichScope, pagedRows, rows]);

  const estimatedUniqueCount = useMemo(() => {
    const keys = new Set(scopeTargets.map((r) => normalizeDedupKey(r.title, r.releaseYear)));
    return keys.size;
  }, [scopeTargets]);

  function updateRow(rowNumber: number, patch: Partial<EditableImportRow>) {
    onRowsChange(rows.map((r) => (r.rowNumber === rowNumber ? { ...r, ...patch } : r)));
  }

  function toggleAllVisible(select: boolean) {
    const visibleSet = new Set(visibleRows.map((r) => r.rowNumber));
    onRowsChange(rows.map((r) => (visibleSet.has(r.rowNumber) ? { ...r, included: select } : r)));
  }

  function clearBulkInputs() {
    setBulkHomeCode('');
    setBulkFormat('');
    setBulkAudioSpec('');
    setBulkEdition('');
    setBulkPrice('');
    setBulkYear('');
    setBulkNotes('');
  }

  function handleApplyBulkFill(overwrite: boolean) {
    const trimmedHome = bulkHomeCode.trim();
    const trimmedFormat = bulkFormat.trim();
    const trimmedAudio = bulkAudioSpec.trim();
    const trimmedEdition = bulkEdition.trim();
    const trimmedNotes = bulkNotes.trim();
    const parsedPrice = bulkPrice.trim() ? Number.parseInt(bulkPrice.trim(), 10) : null;
    const validPrice =
      parsedPrice !== null && Number.isFinite(parsedPrice) && parsedPrice >= 0 ? parsedPrice : null;
    const parsedYear = bulkYear.trim() ? Number.parseInt(bulkYear.trim(), 10) : null;
    const validYear =
      parsedYear !== null && Number.isFinite(parsedYear) && parsedYear >= 1800 && parsedYear <= 9999
        ? parsedYear
        : null;

    if (
      !trimmedHome &&
      !trimmedFormat &&
      !trimmedAudio &&
      !trimmedEdition &&
      !trimmedNotes &&
      validPrice === null &&
      validYear === null
    ) {
      pushToast({ tone: 'info', title: t('bulkFillNoFieldsToast') });
      return;
    }

    const visibleSet = new Set(visibleRows.map((r) => r.rowNumber));
    let homeOffset = 0;
    let updatedRows = 0;

    const nextRows = rows.map((row) => {
      const inScope =
        bulkScope === 'all'
          ? true
          : bulkScope === 'visible'
            ? visibleSet.has(row.rowNumber)
            : row.included && Boolean(row.title.trim());

      if (!inScope) return row;

      let changed = false;
      const patch: Partial<EditableImportRow> = {};

      if (trimmedHome && (overwrite || !row.homeCode?.trim())) {
        patch.homeCode = bulkAutoNumber
          ? formatSequentialCode(trimmedHome, homeOffset)
          : trimmedHome;
        homeOffset += 1;
        changed = true;
      }
      if (trimmedFormat && (overwrite || !row.format?.trim())) {
        patch.format = trimmedFormat;
        changed = true;
      }
      if (trimmedAudio && (overwrite || !row.audioSpec?.trim())) {
        patch.audioSpec = trimmedAudio;
        changed = true;
      }
      if (trimmedEdition && (overwrite || !row.edition?.trim())) {
        patch.edition = trimmedEdition;
        changed = true;
      }
      if (trimmedNotes && (overwrite || !row.notes?.trim())) {
        patch.notes = trimmedNotes;
        changed = true;
      }
      if (validPrice !== null && (overwrite || row.price === null)) {
        patch.price = validPrice;
        changed = true;
      }
      if (validYear !== null && (overwrite || row.releaseYear === null)) {
        patch.releaseYear = validYear;
        changed = true;
      }

      if (!changed) return row;
      updatedRows += 1;
      return { ...row, ...patch };
    });

    onRowsChange(nextRows);
    pushToast({
      tone: 'success',
      title: t('bulkFillAppliedToast', { count: updatedRows }),
    });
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
    if (scopeTargets.length === 0) return;

    stopEnrichRef.current = false;
    let workingRows = [...rows];
    const rowIndexByNumber = new Map<number, number>();
    workingRows.forEach((r, idx) => rowIndexByNumber.set(r.rowNumber, idx));

    // Pre-seed cache with any rows already enriched in this review session
    const detailCache = new Map<string, TmdbMovieDetailDto>();
    for (const r of workingRows) {
      if (r.tmdbId && r.title.trim()) {
        const key = normalizeDedupKey(r.title, r.releaseYear);
        if (!detailCache.has(key)) {
          detailCache.set(key, {
            tmdbId: r.tmdbId,
            imdbId: r.imdbId ?? null,
            title: r.title,
            originalTitle: r.originalTitle,
            vietnameseTitle: r.vietnameseTitle,
            releaseYear: r.releaseYear,
            overview: r.overview ?? null,
            genres: r.genres ?? [],
            runtimeMinutes: r.runtimeMinutes ?? null,
            posterUrl: r.posterUrl ?? null,
            backdropUrl: r.backdropUrl ?? null,
            tmdbRating: r.tmdbRating ?? null,
            director: r.director ?? null,
            cast: r.cast ?? [],
          });
        }
      }
    }

    let done = 0;
    let reqs = 0;
    let exact = 0;
    let ambiguous = 0;
    let notFound = 0;

    setEnrichProgress({
      done: 0,
      total: scopeTargets.length,
      reqs: 0,
      exact: 0,
      ambiguous: 0,
      notFound: 0,
    });

    try {
      // First resolve rows that already match the local detail cache (0 TMDB requests)
      const pendingTargets: EditableImportRow[] = [];
      let cacheHits = 0;
      for (const target of scopeTargets) {
        const cached = detailCache.get(normalizeDedupKey(target.title, target.releaseYear));
        if (cached) {
          const idx = rowIndexByNumber.get(target.rowNumber);
          if (idx !== undefined && workingRows[idx]) {
            workingRows[idx] = applyTmdbDetail(workingRows[idx], cached);
            done += 1;
            exact += 1;
            cacheHits += 1;
          }
        } else {
          pendingTargets.push(target);
        }
      }

      if (cacheHits > 0) {
        workingRows = [...workingRows];
        onRowsChange(workingRows);
        setEnrichProgress({
          done,
          total: scopeTargets.length,
          reqs,
          exact,
          ambiguous,
          notFound,
        });
      }

      for (let i = 0; i < pendingTargets.length; i += 20) {
        if (stopEnrichRef.current) break;

        const chunk = pendingTargets.slice(i, i + 20);
        // Apply cached details discovered in earlier chunks without hitting TMDB again
        const toFetch: EditableImportRow[] = [];
        const chunkCacheApplied: EditableImportRow[] = [];

        for (const item of chunk) {
          const cached = detailCache.get(normalizeDedupKey(item.title, item.releaseYear));
          if (cached) {
            chunkCacheApplied.push(item);
            const idx = rowIndexByNumber.get(item.rowNumber);
            if (idx !== undefined && workingRows[idx]) {
              workingRows[idx] = applyTmdbDetail(workingRows[idx], cached);
              exact += 1;
            }
          } else {
            toFetch.push(item);
          }
        }
        done += chunkCacheApplied.length;

        if (toFetch.length > 0) {
          const matchResponse = await matchTmdbBatch(
            toFetch.map((r) => ({
              rowNumber: r.rowNumber,
              title: r.title,
              vietnameseTitle: r.vietnameseTitle,
              releaseYear: r.releaseYear,
            })),
            locale,
          );

          reqs += matchResponse.tmdbRequestsCount;
          setTotalTmdbReqs((prev) => prev + matchResponse.tmdbRequestsCount);

          for (const res of matchResponse.results) {
            const idx = rowIndexByNumber.get(res.rowNumber);
            if (idx === undefined) continue;
            const current = workingRows[idx];
            if (!current) continue;

            if (res.status === 'exact' && res.selected) {
              workingRows[idx] = applyTmdbDetail(current, res.selected);
              detailCache.set(normalizeDedupKey(current.title, current.releaseYear), res.selected);
              exact += 1;
            } else if (res.status === 'ambiguous') {
              workingRows[idx] = {
                ...current,
                tmdbStatus: 'ambiguous',
                tmdbCandidates: res.candidates,
              };
              ambiguous += 1;
            } else {
              workingRows[idx] = {
                ...current,
                tmdbStatus: 'not_found',
                tmdbCandidates: [],
              };
              notFound += 1;
            }
            done += 1;
          }
        }

        // Commit every completed chunk immediately so stopping midway preserves progress
        workingRows = [...workingRows];
        onRowsChange(workingRows);
        setEnrichProgress({
          done,
          total: scopeTargets.length,
          reqs,
          exact,
          ambiguous,
          notFound,
        });
      }

      pushToast({
        tone: 'success',
        title: t('enrichBatchSummaryToast', { exact, ambiguous, reqs }),
      });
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
      setTotalTmdbReqs((prev) => prev + 1);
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
      <div className="flex flex-wrap items-center gap-2 rounded-panel border border-border bg-warm/35 px-3.5 py-2.5 text-xs">
        <span className="font-semibold text-foreground">
          {t('reviewSummaryCounts', {
            total: rows.length,
            included: includedCount,
            enriched: enrichedCount,
          })}
        </span>
        {totalTmdbReqs > 0 && (
          <Badge variant="blue" className="ml-auto font-mono">
            {t('tmdbReqsUsed', { count: totalTmdbReqs })}
          </Badge>
        )}
      </div>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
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
              onClick={() => {
                setFilter(tab.key);
                setPage(1);
              }}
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

        <div className="flex flex-wrap items-center gap-2">
          <SearchInput
            aria-label={t('searchRowsLabel')}
            placeholder={t('searchRowsPlaceholder')}
            value={searchText}
            onChange={(e) => {
              setSearchText(e.target.value);
              setPage(1);
            }}
            onClear={() => {
              setSearchText('');
              setPage(1);
            }}
            wrapperClassName="w-56"
          />

          <Button type="button" variant="ghost" size="sm" onClick={() => toggleAllVisible(true)}>
            {t('selectAllVisible')}
          </Button>
          <Button type="button" variant="ghost" size="sm" onClick={() => toggleAllVisible(false)}>
            {t('deselectAllVisible')}
          </Button>
        </div>
      </div>

      <div className="rounded-panel border border-border bg-warm/35 p-3">
        <button
          type="button"
          onClick={() => setBulkOpen((prev) => !prev)}
          aria-expanded={bulkOpen}
          className="flex w-full items-center justify-between gap-2 text-left"
        >
          <div className="flex items-center gap-2">
            <Layers className="size-4 text-accent-foreground" />
            <div>
              <span className="text-xs font-semibold text-foreground">{t('bulkFillTitle')}</span>
              <span className="ml-2 text-xs text-muted">{t('bulkFillSubtitle')}</span>
            </div>
          </div>
          <ChevronDown
            className={`size-4 text-muted transition-transform ${bulkOpen ? 'rotate-180' : ''}`}
          />
        </button>

        {bulkOpen && (
          <div className="mt-3 space-y-3 border-t border-border/70 pt-3">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Input
                label={t('fieldHomeCode')}
                value={bulkHomeCode}
                onChange={(e) => setBulkHomeCode(e.target.value)}
                placeholder="H-001"
              />
              <Input
                label={t('fieldFormat')}
                value={bulkFormat}
                onChange={(e) => setBulkFormat(e.target.value)}
                placeholder="2D 25G, 4K 66G…"
              />
              <Input
                label={t('fieldAudioSpec')}
                value={bulkAudioSpec}
                onChange={(e) => setBulkAudioSpec(e.target.value)}
                placeholder="Dolby Atmos"
              />
              <Input
                label={t('fieldEdition')}
                value={bulkEdition}
                onChange={(e) => setBulkEdition(e.target.value)}
                placeholder="Theatrical…"
              />
              <NumberInput
                label={t('fieldPrice')}
                unit="VND"
                value={bulkPrice}
                onValueChange={setBulkPrice}
                placeholder="25000"
              />
              <NumberInput
                label={t('fieldYear')}
                maxLength={4}
                value={bulkYear}
                onValueChange={setBulkYear}
                placeholder="2026"
              />
              <div className="sm:col-span-2">
                <Input
                  label={t('fieldNotes')}
                  value={bulkNotes}
                  onChange={(e) => setBulkNotes(e.target.value)}
                  placeholder="Shelf A1…"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex flex-wrap items-center gap-3">
                <select
                  aria-label={t('bulkFillTitle')}
                  value={bulkScope}
                  onChange={(e) => setBulkScope(e.target.value as BulkScope)}
                  className="h-control-sm rounded-control border border-border bg-surface px-2.5 text-xs text-foreground"
                >
                  <option value="included">
                    {t('bulkFillScopeIncluded', { count: includedCount })}
                  </option>
                  <option value="all">{t('bulkFillScopeAll', { count: rows.length })}</option>
                  <option value="visible">
                    {t('bulkFillScopeVisible', { count: visibleRows.length })}
                  </option>
                </select>

                <Checkbox
                  label={t('bulkFillAutoNumber')}
                  checked={bulkAutoNumber}
                  onCheckedChange={(checked) => setBulkAutoNumber(Boolean(checked))}
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Button type="button" variant="ghost" size="sm" onClick={clearBulkInputs}>
                  {t('bulkFillClearBtn')}
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => handleApplyBulkFill(false)}
                >
                  {t('bulkFillMissingBtn')}
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={() => handleApplyBulkFill(true)}
                >
                  {t('bulkFillOverwriteBtn')}
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>

      {tmdbConfigured && (
        <div className="flex flex-col gap-3 rounded-panel border border-border bg-surface p-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label={t('enrichScopeLabel')}
              value={enrichScope}
              disabled={Boolean(enrichProgress)}
              onChange={(e) => setEnrichScope(e.target.value as EnrichScope)}
              className="h-control-sm rounded-control border border-border bg-surface px-2.5 text-xs text-foreground"
            >
              <option value="page">
                {t('enrichScopePage', {
                  count: pagedRows.filter((r) => r.included && !r.tmdbId).length,
                })}
              </option>
              <option value="next100">{t('enrichScopeNext100')}</option>
              <option value="all">{t('enrichScopeAll', { count: unenrichedCount })}</option>
            </select>

            <span className="text-xs text-muted">
              {t('enrichEstimate', {
                unique: estimatedUniqueCount,
                minReqs: estimatedUniqueCount,
                maxReqs: estimatedUniqueCount * 2,
              })}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {enrichProgress ? (
              <Button
                type="button"
                variant="danger"
                size="sm"
                onClick={() => {
                  stopEnrichRef.current = true;
                }}
              >
                <Square className="size-3.5" />
                {t('stopEnrichButton')}
              </Button>
            ) : (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={scopeTargets.length === 0}
                onClick={() => void handleBatchEnrich()}
              >
                <Sparkles className="size-3.5" />
                {t('enrichBatchButton')} ({scopeTargets.length})
              </Button>
            )}
          </div>
        </div>
      )}

      {enrichProgress && (
        <div className="space-y-1.5 rounded-panel border border-accent-border bg-accent-soft/45 p-3">
          <div className="flex flex-wrap justify-between gap-2 text-xs font-medium">
            <span>
              {t('enrichBatchProgress', {
                done: enrichProgress.done,
                total: enrichProgress.total,
              })}
              {' · '}
              <span className="font-mono">
                {t('enrichProgressBreakdown', {
                  reqs: enrichProgress.reqs,
                  exact: enrichProgress.exact,
                  ambiguous: enrichProgress.ambiguous,
                  notFound: enrichProgress.notFound,
                })}
              </span>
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
            <TableHead>{t('colHomeCode')}</TableHead>
            <TableHead>{t('colSellerCatalog')}</TableHead>
            <TableHead>Movie &amp; Vietnamese Title</TableHead>
            <TableHead>Year</TableHead>
            <TableHead>Format</TableHead>
            <TableHead>Audio / Spec</TableHead>
            <TableHead>Price</TableHead>
            <TableHead>TMDB / Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {pagedRows.map((row) => (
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
                  aria-label={`Home ID row ${row.rowNumber}`}
                  value={row.homeCode ?? ''}
                  onChange={(e) => updateRow(row.rowNumber, { homeCode: e.target.value || null })}
                  placeholder="H-001"
                  className="h-7 w-20 rounded-small border border-border bg-surface px-2 font-mono text-xs focus:border-primary focus:outline-none"
                />
              </TableCell>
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

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <div className="flex items-center gap-2 text-xs text-muted">
          <span>{t('rowsPerPageLabel')}</span>
          <select
            aria-label={t('rowsPerPageLabel')}
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number.parseInt(e.target.value, 10));
              setPage(1);
            }}
            className="h-control-sm rounded-control border border-border bg-surface px-2 font-mono text-xs text-foreground"
          >
            <option value={25}>25</option>
            <option value={50}>50</option>
            <option value={100}>100</option>
          </select>
        </div>

        <Pagination
          page={safePage}
          pageSize={pageSize}
          totalItems={visibleRows.length}
          onPageChange={setPage}
        />
      </div>
    </div>
  );
}
