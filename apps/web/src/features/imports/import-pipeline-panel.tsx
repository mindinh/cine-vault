'use client';

import type {
  ImportCleanerConfig,
  ImportColumnKey,
  ImportDefaultsConfig,
  ImportExtractorConfig,
  ImportMapping,
  ImportPreviewRowDto,
} from '@cine-vault/shared';
import { useState } from 'react';
import { RefreshCw, Save, Wand2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Badge, Button, Checkbox, Input, NumberInput, Select } from '@/components/ui';

export const MAPPING_FIELDS: Array<{ key: ImportColumnKey; label: string }> = [
  { key: 'title', label: 'Movie Title *' },
  { key: 'vietnameseTitle', label: 'Vietnamese Title' },
  { key: 'originalTitle', label: 'Original Title' },
  { key: 'releaseYear', label: 'Release Year' },
  { key: 'homeCode', label: 'Home ID (ID ở nhà)' },
  { key: 'catalogNumber', label: 'Seller Catalog #' },
  { key: 'format', label: 'Format' },
  { key: 'audioSpec', label: 'Audio / Spec' },
  { key: 'edition', label: 'Edition' },
  { key: 'price', label: 'Price (VND)' },
  { key: 'fileSizeMb', label: 'Size (MB)' },
  { key: 'notes', label: 'Notes' },
];

export function ImportPipelinePanel({
  headers,
  mapping,
  extractors,
  cleaners,
  defaults,
  previewRows,
  totalSheetRows,
  truncated,
  isParsing,
  isSavingPreset,
  parseError,
  onMappingChange,
  onExtractorsChange,
  onCleanersChange,
  onDefaultsChange,
  onRefreshPreview,
  onSavePreset,
}: {
  headers: string[];
  mapping: ImportMapping;
  extractors: ImportExtractorConfig;
  cleaners: ImportCleanerConfig;
  defaults: ImportDefaultsConfig;
  previewRows: ImportPreviewRowDto[];
  totalSheetRows: number;
  truncated: boolean;
  isParsing: boolean;
  isSavingPreset: boolean;
  parseError: string | null;
  onMappingChange: (next: ImportMapping) => void;
  onExtractorsChange: (next: ImportExtractorConfig) => void;
  onCleanersChange: (next: ImportCleanerConfig) => void;
  onDefaultsChange: (next: ImportDefaultsConfig) => void;
  onRefreshPreview: () => void;
  onSavePreset: (name: string) => void;
}) {
  const t = useTranslations('imports');
  const [presetName, setPresetName] = useState('');

  const headerOptions = headers.map((header) => ({ value: header, label: header }));
  const smart = extractors.smartDiscTitle;
  const delim = extractors.delimiterSplit ?? {
    enabled: false,
    sourceHeader: headers[0] ?? '',
    delimiter: '|',
    targets: ['catalogNumber', 'title', 'releaseYear', 'format', 'audioSpec'],
  };
  const customRegex = extractors.customRegex ?? {
    enabled: false,
    sourceHeader: headers[0] ?? '',
    pattern: '',
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {MAPPING_FIELDS.map((field) => (
          <Select
            key={field.key}
            label={field.label}
            value={mapping[field.key] || '__skip__'}
            onValueChange={(value) =>
              onMappingChange({
                ...mapping,
                [field.key]: value === '__skip__' ? undefined : value,
              })
            }
            options={[{ value: '__skip__', label: '— Skip —' }, ...headerOptions]}
          />
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="space-y-4 rounded-panel border border-border bg-warm/35 p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Wand2 className="size-4 text-accent-foreground" />
              <h3 className="text-sm font-semibold text-foreground">Smart Disc Title Parser</h3>
            </div>
            <Checkbox
              label="Enable"
              checked={smart.enabled}
              onCheckedChange={(checked) =>
                onExtractorsChange({
                  ...extractors,
                  smartDiscTitle: { ...smart, enabled: Boolean(checked) },
                })
              }
            />
          </div>

          {smart.enabled && (
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              <Checkbox
                label="Catalog #"
                checked={smart.extractCatalogNumber}
                onCheckedChange={(checked) =>
                  onExtractorsChange({
                    ...extractors,
                    smartDiscTitle: { ...smart, extractCatalogNumber: Boolean(checked) },
                  })
                }
              />
              <Checkbox
                label="Release Year"
                checked={smart.extractReleaseYear}
                onCheckedChange={(checked) =>
                  onExtractorsChange({
                    ...extractors,
                    smartDiscTitle: { ...smart, extractReleaseYear: Boolean(checked) },
                  })
                }
              />
              <Checkbox
                label="Vietnamese Title"
                checked={smart.extractVietnameseTitle}
                onCheckedChange={(checked) =>
                  onExtractorsChange({
                    ...extractors,
                    smartDiscTitle: { ...smart, extractVietnameseTitle: Boolean(checked) },
                  })
                }
              />
              <Checkbox
                label="Format"
                checked={smart.extractFormat}
                onCheckedChange={(checked) =>
                  onExtractorsChange({
                    ...extractors,
                    smartDiscTitle: { ...smart, extractFormat: Boolean(checked) },
                  })
                }
              />
              <Checkbox
                label="Audio / Spec"
                checked={smart.extractAudioSpec}
                onCheckedChange={(checked) =>
                  onExtractorsChange({
                    ...extractors,
                    smartDiscTitle: { ...smart, extractAudioSpec: Boolean(checked) },
                  })
                }
              />
              <Checkbox
                label="Edition"
                checked={smart.extractEdition}
                onCheckedChange={(checked) =>
                  onExtractorsChange({
                    ...extractors,
                    smartDiscTitle: { ...smart, extractEdition: Boolean(checked) },
                  })
                }
              />
              <div className="col-span-2 pt-1 sm:col-span-3">
                <Checkbox
                  label="Overwrite explicitly mapped columns"
                  checked={smart.overwriteMapped}
                  onCheckedChange={(checked) =>
                    onExtractorsChange({
                      ...extractors,
                      smartDiscTitle: { ...smart, overwriteMapped: Boolean(checked) },
                    })
                  }
                />
              </div>
            </div>
          )}

          <div className="border-t border-border pt-3">
            <p className="mb-2 text-xs font-semibold text-foreground">Cleaners</p>
            <div className="flex flex-wrap gap-4">
              <Checkbox
                label="Title Case ALL CAPS"
                checked={cleaners.normalizeTitleCase}
                onCheckedChange={(checked) =>
                  onCleanersChange({ ...cleaners, normalizeTitleCase: Boolean(checked) })
                }
              />
              <Checkbox
                label="Normalize VND / 25k"
                checked={cleaners.normalizeCurrency}
                onCheckedChange={(checked) =>
                  onCleanersChange({ ...cleaners, normalizeCurrency: Boolean(checked) })
                }
              />
              <Checkbox
                label="Trim whitespace"
                checked={cleaners.trimWhitespace}
                onCheckedChange={(checked) =>
                  onCleanersChange({ ...cleaners, trimWhitespace: Boolean(checked) })
                }
              />
            </div>
          </div>
        </div>

        <div className="space-y-4 rounded-panel border border-border bg-warm/35 p-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-foreground">Delimiter Split (optional)</h3>
              <Checkbox
                label="Enable"
                checked={delim.enabled}
                onCheckedChange={(checked) =>
                  onExtractorsChange({
                    ...extractors,
                    delimiterSplit: { ...delim, enabled: Boolean(checked) },
                  })
                }
              />
            </div>

            {delim.enabled && (
              <div className="space-y-3">
                <div className="grid grid-cols-[1fr_6rem] gap-2">
                  <Select
                    label="Source column"
                    value={delim.sourceHeader || headers[0] || ''}
                    onValueChange={(val) =>
                      onExtractorsChange({
                        ...extractors,
                        delimiterSplit: { ...delim, sourceHeader: val },
                      })
                    }
                    options={headerOptions}
                  />
                  <Input
                    label="Delimiter"
                    value={delim.delimiter}
                    onChange={(e) =>
                      onExtractorsChange({
                        ...extractors,
                        delimiterSplit: { ...delim, delimiter: e.target.value },
                      })
                    }
                    placeholder="|"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {[0, 1, 2, 3, 4].map((idx) => (
                    <Select
                      key={idx}
                      label={`Part ${idx + 1}`}
                      value={delim.targets[idx] ?? '__skip__'}
                      onValueChange={(val) => {
                        const nextTargets = [...delim.targets];
                        nextTargets[idx] = val === '__skip__' ? null : (val as ImportColumnKey);
                        onExtractorsChange({
                          ...extractors,
                          delimiterSplit: { ...delim, targets: nextTargets },
                        });
                      }}
                      options={[
                        { value: '__skip__', label: '— Ignore —' },
                        ...MAPPING_FIELDS.map((f) => ({ value: f.key, label: f.label })),
                      ]}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="space-y-3 border-t border-border pt-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-foreground">
                Custom Named-Group Regex (optional)
              </h3>
              <Checkbox
                label="Enable"
                checked={customRegex.enabled}
                onCheckedChange={(checked) =>
                  onExtractorsChange({
                    ...extractors,
                    customRegex: { ...customRegex, enabled: Boolean(checked) },
                  })
                }
              />
            </div>

            {customRegex.enabled && (
              <div className="space-y-2.5">
                <Select
                  label="Source column"
                  value={customRegex.sourceHeader || headers[0] || ''}
                  onValueChange={(val) =>
                    onExtractorsChange({
                      ...extractors,
                      customRegex: { ...customRegex, sourceHeader: val },
                    })
                  }
                  options={headerOptions}
                />
                <Input
                  label="Pattern"
                  value={customRegex.pattern}
                  onChange={(e) =>
                    onExtractorsChange({
                      ...extractors,
                      customRegex: { ...customRegex, pattern: e.target.value },
                    })
                  }
                  placeholder="(?<catalogNumber>[A-Z0-9]+)\.(?<title>.+?)\s+(?<releaseYear>\d{4})"
                  className="font-mono text-xs"
                />
                <p className="font-mono text-[11px] text-muted">
                  Groups: homeCode, catalogNumber, title, vietnameseTitle, releaseYear, format,
                  audioSpec, edition
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="space-y-3 rounded-panel border border-border bg-warm/35 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-foreground">{t('defaultsTitle')}</h3>
            <p className="text-xs text-muted">{t('defaultsDescription')}</p>
          </div>
          <Checkbox
            label={t('defaultsOverwrite')}
            checked={Boolean(defaults.overwriteExisting)}
            onCheckedChange={(checked) =>
              onDefaultsChange({ ...defaults, overwriteExisting: Boolean(checked) })
            }
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Input
            label={t('fieldHomeCode')}
            value={defaults.homeCode ?? ''}
            onChange={(e) => onDefaultsChange({ ...defaults, homeCode: e.target.value })}
            placeholder="H-001"
          />
          <Input
            label={t('fieldFormat')}
            value={defaults.format ?? ''}
            onChange={(e) => onDefaultsChange({ ...defaults, format: e.target.value })}
            placeholder="2D 25G, 4K 66G…"
          />
          <Input
            label={t('fieldAudioSpec')}
            value={defaults.audioSpec ?? ''}
            onChange={(e) => onDefaultsChange({ ...defaults, audioSpec: e.target.value })}
            placeholder="Dolby Atmos"
          />
          <Input
            label={t('fieldEdition')}
            value={defaults.edition ?? ''}
            onChange={(e) => onDefaultsChange({ ...defaults, edition: e.target.value })}
            placeholder="Theatrical…"
          />
          <NumberInput
            label={t('fieldPrice')}
            unit="VND"
            value={
              defaults.price !== null && defaults.price !== undefined ? String(defaults.price) : ''
            }
            onValueChange={(val) => {
              const num = val.trim() ? Number.parseInt(val.trim(), 10) : null;
              onDefaultsChange({
                ...defaults,
                price: num !== null && Number.isFinite(num) ? num : null,
              });
            }}
            placeholder="25000"
          />
          <NumberInput
            label={t('fieldYear')}
            maxLength={4}
            value={
              defaults.releaseYear !== null && defaults.releaseYear !== undefined
                ? String(defaults.releaseYear)
                : ''
            }
            onValueChange={(val) => {
              const num = val.trim() ? Number.parseInt(val.trim(), 10) : null;
              onDefaultsChange({
                ...defaults,
                releaseYear: num !== null && Number.isFinite(num) ? num : null,
              });
            }}
            placeholder="2026"
          />
          <div className="sm:col-span-2">
            <Input
              label={t('fieldNotes')}
              value={defaults.notes ?? ''}
              onChange={(e) => onDefaultsChange({ ...defaults, notes: e.target.value })}
              placeholder="Shelf A1…"
            />
          </div>
        </div>
      </div>

      {parseError && (
        <p className="rounded-control border border-danger-border bg-danger-soft px-3 py-2 text-xs text-danger">
          {parseError}
        </p>
      )}

      <div className="flex flex-col gap-3 rounded-panel border border-border bg-surface p-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-1 flex-wrap items-end gap-2">
          <Input
            label={t('savePresetTitle')}
            value={presetName}
            onChange={(e) => setPresetName(e.target.value)}
            placeholder={t('presetNamePlaceholder')}
            className="w-60"
          />
          <Button
            type="button"
            variant="secondary"
            disabled={!presetName.trim() || isSavingPreset}
            onClick={() => {
              if (!presetName.trim()) return;
              onSavePreset(presetName.trim());
              setPresetName('');
            }}
          >
            <Save className="size-3.5" />
            {t('savePresetButton')}
          </Button>
        </div>

        <Button type="button" variant="secondary" disabled={isParsing} onClick={onRefreshPreview}>
          <RefreshCw className={`size-3.5 ${isParsing ? 'animate-spin' : ''}`} />
          {t('reparseMapping')}
        </Button>
      </div>

      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-foreground">{t('livePreviewTitle')}</h3>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="blue" className="font-mono">
              {t('totalSheetRowsBadge', {
                shown: Math.min(previewRows.length, 5),
                total: totalSheetRows,
              })}
            </Badge>
            {truncated && <Badge variant="warning">{t('truncatedNotice')}</Badge>}
          </div>
        </div>
        <div className="space-y-2">
          {previewRows.slice(0, 5).map((row) => (
            <div
              key={row.rowNumber}
              className="rounded-panel border border-border bg-surface p-3 text-xs"
            >
              {row.rawTitle && (
                <p className="truncate font-mono text-[11px] text-muted">{row.rawTitle}</p>
              )}
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                {row.homeCode && (
                  <Badge variant="blue" className="font-mono">
                    {row.homeCode}
                  </Badge>
                )}
                {row.catalogNumber && (
                  <Badge variant="cream" className="font-mono">
                    {row.catalogNumber}
                  </Badge>
                )}
                <span className="font-semibold text-foreground">{row.title || '—'}</span>
                {row.releaseYear && (
                  <span className="font-mono text-muted">({row.releaseYear})</span>
                )}
                {row.vietnameseTitle && <span className="text-muted">· {row.vietnameseTitle}</span>}
                {row.format && (
                  <Badge variant="blue" className="font-mono">
                    {row.format}
                  </Badge>
                )}
                {row.audioSpec && (
                  <Badge variant="cream" className="font-mono">
                    {row.audioSpec}
                  </Badge>
                )}
                {row.edition && <Badge variant="brown">{row.edition}</Badge>}
                {row.price !== null && (
                  <Badge variant="cream" className="font-mono">
                    {row.price.toLocaleString('vi-VN')}đ
                  </Badge>
                )}
                <Badge
                  variant={
                    row.parseConfidence === 'high'
                      ? 'success'
                      : row.parseConfidence === 'medium'
                        ? 'warning'
                        : 'danger'
                  }
                  className="ml-auto"
                >
                  {row.parseConfidence}
                </Badge>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
