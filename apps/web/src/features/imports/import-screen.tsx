'use client';

import Link from 'next/link';
import type {
  ImportCleanerConfig,
  ImportDefaultsConfig,
  ImportExtractorConfig,
  ImportInspectResponseDto,
  ImportMapping,
} from '@cine-vault/shared';
import { type FormEvent, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, ArrowRight, CheckCircle2, History, ShieldAlert } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { AuthGate } from '@/components/auth-gate';
import { PageHeader } from '@/components/layout/page-header';
import {
  Badge,
  Button,
  buttonVariants,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  DatePicker,
  FileDropzone,
  Input,
  NumberInput,
  ProgressBar,
  Select,
} from '@/components/ui';
import { ImportPipelinePanel } from '@/features/imports/import-pipeline-panel';
import { type EditableImportRow, ImportReviewTable } from '@/features/imports/import-review-table';
import { useAuth } from '@/hooks/use-auth';
import { useImportMutations, useImportPresetsQuery } from '@/hooks/use-catalog';
import { useTmdbStatusQuery } from '@/hooks/use-movies';
import { confirmImportWorkbook } from '@/lib/api/client';
import { useUiStore } from '@/stores/ui-store';

const DEFAULT_EXTRACTORS: ImportExtractorConfig = {
  smartDiscTitle: {
    enabled: true,
    sourceKey: 'title',
    extractCatalogNumber: true,
    extractReleaseYear: true,
    extractVietnameseTitle: true,
    extractFormat: true,
    extractAudioSpec: true,
    extractEdition: true,
    overwriteMapped: false,
  },
};

const DEFAULT_CLEANERS: ImportCleanerConfig = {
  trimWhitespace: true,
  normalizeTitleCase: true,
  normalizeCurrency: true,
};

const SAVE_CHUNK_SIZE = 250;

function getTodayDayString() {
  const now = new Date();
  return [
    String(now.getFullYear()).padStart(4, '0'),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0'),
  ].join('-');
}

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const res = reader.result;
      if (typeof res === 'string') resolve(res);
      else reject(new Error('Could not read file.'));
    };
    reader.onerror = () => reject(new Error('Could not read file.'));
    reader.readAsDataURL(file);
  });
}

export function ImportScreen() {
  const t = useTranslations('imports');
  const tCommon = useTranslations('common');
  const locale = useLocale();
  const queryClient = useQueryClient();
  const pushToast = useUiStore((s) => s.pushToast);

  const { isAuthenticated, isAdmin } = useAuth();
  const presetsQuery = useImportPresetsQuery(isAuthenticated && isAdmin);
  const tmdbStatusQuery = useTmdbStatusQuery(isAuthenticated && isAdmin);
  const { inspectMutation, parseMutation, savePresetMutation } = useImportMutations();

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [batchTitle, setBatchTitle] = useState('');
  const [purchasedAt, setPurchasedAt] = useState(getTodayDayString);
  const [vendor, setVendor] = useState('');
  const [totalAmount, setTotalAmount] = useState('');
  const [fileName, setFileName] = useState('');
  const [fileSizeBytes, setFileSizeBytes] = useState<number | undefined>();
  const [fileBase64, setFileBase64] = useState('');

  const [inspected, setInspected] = useState<ImportInspectResponseDto | null>(null);
  const [selectedSheet, setSelectedSheet] = useState('');
  const [headerRow, setHeaderRow] = useState(1);
  const [selectedPresetId, setSelectedPresetId] = useState('__auto__');

  const [mapping, setMapping] = useState<ImportMapping>({});
  const [extractors, setExtractors] = useState<ImportExtractorConfig>(DEFAULT_EXTRACTORS);
  const [cleaners, setCleaners] = useState<ImportCleanerConfig>(DEFAULT_CLEANERS);
  const [defaults, setDefaults] = useState<ImportDefaultsConfig>({});
  const [previewRows, setPreviewRows] = useState<EditableImportRow[]>([]);
  const [totalSheetRows, setTotalSheetRows] = useState(0);
  const [truncated, setTruncated] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);

  const [saveProgress, setSaveProgress] = useState<{ saved: number; total: number } | null>(null);
  const [confirmError, setConfirmError] = useState<string | null>(null);

  const [createdSummary, setCreatedSummary] = useState<{
    movies: number;
    copies: number;
    batchId: string | null;
  } | null>(null);

  const steps = [t('step1'), t('step2'), t('step3'), t('step4')];
  const presets = presetsQuery.data ?? [];
  const tmdbConfigured = tmdbStatusQuery.data?.configured ?? false;

  async function runInspect(
    name: string,
    base64: string,
    opts?: { sheetName?: string; headerRow?: number },
  ) {
    const res = await inspectMutation.mutateAsync({
      fileName: name,
      fileBase64: base64,
      sheetName: opts?.sheetName,
      headerRow: opts?.headerRow,
    });
    setInspected(res);
    setSelectedSheet(res.activeSheet);
    setHeaderRow(res.detectedHeaderRow);
  }

  async function handleFileSelect(file: File) {
    setFileName(file.name);
    setFileSizeBytes(file.size);
    if (!batchTitle.trim()) {
      setBatchTitle(file.name.replace(/\.xlsx$/i, ''));
    }
    const base64 = await readFileAsBase64(file);
    setFileBase64(base64);
    await runInspect(file.name, base64);
  }

  function clearSelectedFile() {
    setFileName('');
    setFileSizeBytes(undefined);
    setFileBase64('');
    setInspected(null);
    setSelectedSheet('');
    setHeaderRow(1);
    setTotalSheetRows(0);
    setTruncated(false);
  }

  function handlePresetSelect(presetId: string) {
    setSelectedPresetId(presetId);
    if (presetId === '__auto__') {
      setExtractors(DEFAULT_EXTRACTORS);
      setCleaners(DEFAULT_CLEANERS);
      setDefaults({});
      return;
    }
    const found = presets.find((p) => p.id === presetId);
    if (!found) return;
    if (found.config.sheetName && inspected?.sheetNames.includes(found.config.sheetName)) {
      setSelectedSheet(found.config.sheetName);
    }
    if (found.config.headerRow) {
      setHeaderRow(found.config.headerRow);
    }
    setMapping(found.config.mapping);
    setExtractors(found.config.extractors);
    setCleaners(found.config.cleaners);
    setDefaults(found.config.defaults ?? {});
  }

  async function executeParse(nextStep?: 2 | 3, sampleLimit?: number) {
    if (!fileBase64 || !fileName) return;
    setParseError(null);
    try {
      const result = await parseMutation.mutateAsync({
        fileName,
        fileBase64,
        sheetName: selectedSheet || undefined,
        headerRow,
        sampleLimit,
        mapping: Object.keys(mapping).length > 0 ? mapping : undefined,
        pipelineConfig: {
          sheetName: selectedSheet || undefined,
          headerRow,
          mapping,
          extractors,
          cleaners,
          defaults,
        },
      });
      setMapping(result.suggestedMapping);
      setTotalSheetRows(result.totalSheetRows);
      setTruncated(result.truncated);
      setPreviewRows(
        result.rows.map((r) => ({
          ...r,
          included: !r.error,
        })),
      );
      if (nextStep) setStep(nextStep);
    } catch (err) {
      setParseError(err instanceof Error ? err.message : 'Failed to parse workbook.');
    }
  }

  async function handleStep1Submit(e: FormEvent) {
    e.preventDefault();
    await executeParse(2, 15);
  }

  async function handleSavePreset(name: string) {
    await savePresetMutation.mutateAsync({
      name,
      vendor: vendor.trim() || undefined,
      config: {
        sheetName: selectedSheet || undefined,
        headerRow,
        mapping,
        extractors,
        cleaners,
        defaults,
      },
    });
  }

  async function handleConfirmImport() {
    const acceptedRows = previewRows.filter((r) => r.included && Boolean(r.title.trim()));
    if (acceptedRows.length === 0) return;

    const skippedCount = previewRows.length - acceptedRows.length;
    const parsedTotal = totalAmount.trim() ? Number(totalAmount.trim()) : undefined;

    setConfirmError(null);
    setSaveProgress({ saved: 0, total: acceptedRows.length });

    let existingBatchId: string | undefined;
    let existingImportRecordId: string | undefined;
    let finalMovies = 0;
    let finalCopies = 0;

    try {
      for (let i = 0; i < acceptedRows.length; i += SAVE_CHUNK_SIZE) {
        const chunk = acceptedRows.slice(i, i + SAVE_CHUNK_SIZE);
        const chunkIndex = Math.floor(i / SAVE_CHUNK_SIZE) + 1;

        try {
          const res = await confirmImportWorkbook(
            {
              fileName,
              batchTitle: batchTitle.trim() || fileName,
              vendor: vendor.trim() || undefined,
              purchasedAt: purchasedAt
                ? new Date(`${purchasedAt}T12:00:00`).toISOString()
                : undefined,
              totalPrice: i === 0 && Number.isFinite(parsedTotal) ? parsedTotal : undefined,
              existingBatchId,
              existingImportRecordId,
              skippedRowsCount: i === 0 ? skippedCount : 0,
              rows: chunk,
            },
            locale,
          );

          existingBatchId = res.importRecord.purchaseBatchId ?? existingBatchId;
          existingImportRecordId = res.importRecord.id;
          finalMovies = res.importRecord.createdMovies;
          finalCopies = res.importRecord.createdCopies;

          setSaveProgress({
            saved: Math.min(i + chunk.length, acceptedRows.length),
            total: acceptedRows.length,
          });
        } catch (chunkErr) {
          const msg = chunkErr instanceof Error ? chunkErr.message : 'Failed to save import batch.';
          throw new Error(`Chunk ${chunkIndex} (rows ${i + 1}–${i + chunk.length}): ${msg}`, {
            cause: chunkErr,
          });
        }
      }

      void queryClient.invalidateQueries({ queryKey: ['imports'] });
      void queryClient.invalidateQueries({ queryKey: ['movies'] });
      void queryClient.invalidateQueries({ queryKey: ['purchases'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });

      pushToast({
        tone: 'success',
        title: locale === 'vi' ? 'Đã nhập danh sách phim thành công' : 'Excel import completed',
        description: `${finalMovies} movies · ${finalCopies} discs`,
      });

      setCreatedSummary({
        movies: finalMovies,
        copies: finalCopies,
        batchId: existingBatchId ?? null,
      });
      setStep(4);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not save import batch.';
      setConfirmError(msg);
      pushToast({ tone: 'error', title: msg });
    } finally {
      setSaveProgress(null);
    }
  }

  function resetWizard() {
    setStep(1);
    clearSelectedFile();
    setMapping({});
    setExtractors(DEFAULT_EXTRACTORS);
    setCleaners(DEFAULT_CLEANERS);
    setDefaults({});
    setPreviewRows([]);
    setParseError(null);
    setConfirmError(null);
    setCreatedSummary(null);
  }

  return (
    <>
      <PageHeader
        eyebrow={t('eyebrow')}
        title={t('title')}
        description={t('description')}
        actions={
          <Link href="/imports/history" className={buttonVariants({ variant: 'secondary' })}>
            <History className="size-4" />
            {t('history')}
          </Link>
        }
      />

      <AuthGate>
        {isAuthenticated && !isAdmin ? (
          <Card>
            <CardContent className="flex items-center gap-3 py-10 text-sm text-muted">
              <ShieldAlert className="size-5 shrink-0 text-warning" />
              <span>{tCommon('adminOnlyNotice')}</span>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-6">
            <ol aria-label={t('stepsLabel')} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {steps.map((label, idx) => {
                const number = (idx + 1) as 1 | 2 | 3 | 4;
                const active = step === number;
                const done = step > number;
                return (
                  <li
                    key={label}
                    className={`flex items-center gap-3 rounded-panel border px-4 py-2.5 transition-colors ${
                      active
                        ? 'border-primary/40 bg-surface text-foreground shadow-control'
                        : done
                          ? 'border-success-border bg-success-soft/50 text-foreground'
                          : 'border-border bg-warm/45 text-muted'
                    }`}
                  >
                    <span
                      className={`inline-flex size-6 shrink-0 items-center justify-center rounded-small font-mono text-xs font-semibold ${
                        active
                          ? 'bg-primary text-primary-foreground'
                          : done
                            ? 'bg-success text-white'
                            : 'bg-surface text-muted'
                      }`}
                    >
                      {number}
                    </span>
                    <span className="truncate text-xs font-medium sm:text-sm">{label}</span>
                  </li>
                );
              })}
            </ol>

            {step === 1 && (
              <form onSubmit={handleStep1Submit} className="grid gap-6 lg:grid-cols-[1.15fr_1fr]">
                <Card>
                  <CardHeader>
                    <CardTitle>{t('purchaseDetails')}</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <Input
                      label={t('batchTitle')}
                      required
                      value={batchTitle}
                      onChange={(e) => setBatchTitle(e.target.value)}
                      placeholder={t('batchTitlePlaceholder')}
                    />
                    <div className="grid gap-4 sm:grid-cols-2">
                      <DatePicker
                        label={t('purchaseDate')}
                        value={purchasedAt}
                        onValueChange={setPurchasedAt}
                      />
                      <Input
                        label={t('seller')}
                        value={vendor}
                        onChange={(e) => setVendor(e.target.value)}
                        placeholder={t('sellerPlaceholder')}
                      />
                    </div>
                    <NumberInput
                      label={t('totalAmount')}
                      unit="VND"
                      hint={t('optional')}
                      value={totalAmount}
                      onValueChange={setTotalAmount}
                      placeholder="1500000"
                    />
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>{t('workbookTitle')}</CardTitle>
                    <CardDescription>{t('workbookLimits')}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <FileDropzone
                      label={t('workbookFile')}
                      prompt={t('choosePurchaseList')}
                      hint={t('workbookLimits')}
                      accept=".xlsx"
                      fileName={fileName || undefined}
                      fileSizeBytes={fileSizeBytes}
                      onFileSelected={(file) => void handleFileSelect(file)}
                      onClear={clearSelectedFile}
                    />

                    {inspectMutation.isPending && (
                      <p className="text-xs text-muted">{t('inspecting')}</p>
                    )}

                    {inspected && (
                      <div className="space-y-3 rounded-panel border border-border bg-warm/35 p-3">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 pb-2">
                          <span className="text-xs font-medium text-foreground">
                            {inspected.activeSheet}
                          </span>
                          <Badge variant="blue" className="font-mono">
                            {t('detectedRowsBadge', { count: inspected.totalDataRows })}
                          </Badge>
                        </div>

                        <div className="grid gap-3 sm:grid-cols-2">
                          <Select
                            label={t('sheetLabel')}
                            value={selectedSheet}
                            onValueChange={(val) => {
                              setSelectedSheet(val);
                              void runInspect(fileName, fileBase64, { sheetName: val });
                            }}
                            options={inspected.sheetNames.map((s) => ({ value: s, label: s }))}
                          />
                          <Select
                            label={t('headerRowLabel')}
                            value={String(headerRow)}
                            onValueChange={(val) => {
                              const r = Number.parseInt(val, 10);
                              setHeaderRow(r);
                              void runInspect(fileName, fileBase64, {
                                sheetName: selectedSheet,
                                headerRow: r,
                              });
                            }}
                            options={[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((r) => ({
                              value: String(r),
                              label: `Row ${r}`,
                            }))}
                          />
                        </div>

                        {presets.length > 0 && (
                          <Select
                            label={t('presetLabel')}
                            value={selectedPresetId}
                            onValueChange={handlePresetSelect}
                            options={[
                              { value: '__auto__', label: t('presetNone') },
                              ...presets.map((p) => ({ value: p.id, label: p.name })),
                            ]}
                          />
                        )}
                      </div>
                    )}

                    <Button
                      type="submit"
                      variant="primary"
                      className="w-full"
                      disabled={!fileBase64 || !inspected || parseMutation.isPending}
                    >
                      {parseMutation.isPending ? t('parsing') : t('parseAndContinue')}
                      <ArrowRight className="size-4" />
                    </Button>
                  </CardContent>
                </Card>
              </form>
            )}

            {step === 2 && inspected && (
              <Card>
                <CardHeader>
                  <CardTitle>{t('mappingTitle')}</CardTitle>
                  <CardDescription>{t('mappingDescription')}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <ImportPipelinePanel
                    headers={inspected.headers}
                    mapping={mapping}
                    extractors={extractors}
                    cleaners={cleaners}
                    defaults={defaults}
                    previewRows={previewRows}
                    totalSheetRows={totalSheetRows}
                    truncated={truncated}
                    isParsing={parseMutation.isPending}
                    isSavingPreset={savePresetMutation.isPending}
                    parseError={parseError}
                    onMappingChange={setMapping}
                    onExtractorsChange={setExtractors}
                    onCleanersChange={setCleaners}
                    onDefaultsChange={setDefaults}
                    onRefreshPreview={() => void executeParse(undefined, 15)}
                    onSavePreset={(name) => void handleSavePreset(name)}
                  />

                  <div className="flex items-center justify-between border-t border-border pt-4">
                    <Button variant="secondary" onClick={() => setStep(1)}>
                      <ArrowLeft className="size-4" />
                      {t('back')}
                    </Button>
                    <Button
                      variant="primary"
                      disabled={parseMutation.isPending}
                      onClick={() => void executeParse(3)}
                    >
                      {parseMutation.isPending ? t('parsing') : t('nextReview')}
                      <ArrowRight className="size-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            {step === 3 && (
              <Card>
                <CardHeader>
                  <CardTitle>{t('reviewTitle')}</CardTitle>
                  <CardDescription>
                    {t('reviewDescription', { total: previewRows.length })}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-5">
                  <ImportReviewTable
                    rows={previewRows}
                    tmdbConfigured={tmdbConfigured}
                    onRowsChange={setPreviewRows}
                  />

                  {saveProgress && (
                    <div className="space-y-1.5 rounded-panel border border-accent-border bg-accent-soft/45 p-3">
                      <div className="flex justify-between text-xs font-medium">
                        <span>
                          {t('savingProgress', {
                            saved: saveProgress.saved,
                            total: saveProgress.total,
                          })}
                        </span>
                        <span className="font-mono">
                          {Math.round((saveProgress.saved / Math.max(saveProgress.total, 1)) * 100)}
                          %
                        </span>
                      </div>
                      <ProgressBar value={saveProgress.saved} max={saveProgress.total} />
                    </div>
                  )}

                  {confirmError && (
                    <p className="rounded-control border border-danger-border bg-danger-soft px-3.5 py-2.5 text-xs text-danger">
                      {confirmError}
                    </p>
                  )}

                  <div className="flex items-center justify-between border-t border-border pt-4">
                    <Button
                      variant="secondary"
                      disabled={Boolean(saveProgress)}
                      onClick={() => setStep(2)}
                    >
                      <ArrowLeft className="size-4" />
                      {t('back')}
                    </Button>
                    <Button
                      variant="primary"
                      disabled={
                        Boolean(saveProgress) ||
                        previewRows.filter((r) => r.included && r.title.trim()).length === 0
                      }
                      onClick={() => void handleConfirmImport()}
                    >
                      {saveProgress ? t('confirming') : t('confirmImport')}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            {step === 4 && createdSummary && (
              <Card>
                <CardContent className="flex flex-col items-center px-6 py-14 text-center">
                  <div className="mb-4 flex size-12 items-center justify-center rounded-full bg-success-soft text-success">
                    <CheckCircle2 className="size-6" />
                  </div>
                  <h2 className="font-display text-2xl font-medium tracking-tight">
                    {t('doneTitle')}
                  </h2>
                  <p className="mt-2 max-w-md text-sm text-muted">
                    {t('doneDescription', {
                      movies: createdSummary.movies,
                      copies: createdSummary.copies,
                    })}
                  </p>
                  <div className="mt-6 flex flex-wrap justify-center gap-3">
                    <Link href="/library" className={buttonVariants({ variant: 'primary' })}>
                      {t('goToLibrary')}
                    </Link>
                    {createdSummary.batchId && (
                      <Link
                        href={`/purchases/${createdSummary.batchId}`}
                        className={buttonVariants({ variant: 'secondary' })}
                      >
                        {t('viewBatchDetails')}
                      </Link>
                    )}
                    <Button variant="ghost" onClick={resetWizard}>
                      {t('importAnother')}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        )}
      </AuthGate>
    </>
  );
}
