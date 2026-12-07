'use client';

import type { MovieItemDto } from '@cine-vault/shared';
import { type FormEvent, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Button, Dialog, FormatCombobox, Input, NumberInput } from '@/components/ui';
import type { FormatOption } from '@/components/ui/format-combobox';
import type { CreateMoviePayload, UpdateMoviePayload } from '@/lib/api/client';

function MovieFormFields({
  mode,
  initialMovie,
  formatOptions,
  errorMessage,
  onCreate,
  onUpdate,
}: {
  mode: 'create' | 'edit';
  initialMovie: MovieItemDto | null;
  formatOptions: readonly FormatOption[];
  errorMessage: string | null;
  onCreate: (payload: CreateMoviePayload) => void;
  onUpdate: (id: string, payload: UpdateMoviePayload) => void;
}) {
  const t = useTranslations('library');

  const [title, setTitle] = useState(mode === 'edit' && initialMovie ? initialMovie.title : '');
  const [vietnameseTitle, setVietnameseTitle] = useState(
    mode === 'edit' && initialMovie ? (initialMovie.vietnameseTitle ?? '') : '',
  );
  const [releaseYear, setReleaseYear] = useState(
    mode === 'edit' && initialMovie?.releaseYear ? String(initialMovie.releaseYear) : '',
  );
  const [homeCode, setHomeCode] = useState('');
  const [catalogNumber, setCatalogNumber] = useState('');
  const [format, setFormat] = useState('');
  const [audioSpec, setAudioSpec] = useState('');
  const [edition, setEdition] = useState('');
  const [price, setPrice] = useState('');

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmedTitle = title.trim();
    const parsedYear = releaseYear.trim() ? Number(releaseYear.trim()) : undefined;

    if (mode === 'edit' && initialMovie) {
      onUpdate(initialMovie.id, {
        title: trimmedTitle,
        vietnameseTitle: vietnameseTitle.trim() || undefined,
        releaseYear: parsedYear,
      });
      return;
    }

    const parsedPrice = price.trim() ? Number(price.trim()) : undefined;

    onCreate({
      title: trimmedTitle,
      vietnameseTitle: vietnameseTitle.trim() || undefined,
      releaseYear: parsedYear,
      homeCode: homeCode.trim() || undefined,
      catalogNumber: catalogNumber.trim() || undefined,
      format: format.trim() || undefined,
      audioSpec: audioSpec.trim() || undefined,
      edition: edition.trim() || undefined,
      price: Number.isFinite(parsedPrice) ? parsedPrice : undefined,
    });
  }

  return (
    <form id="movie-form-dialog" onSubmit={handleSubmit} className="space-y-4">
      {errorMessage && (
        <p className="rounded-control border border-danger-border bg-danger-soft px-3 py-2 text-xs text-danger">
          {errorMessage}
        </p>
      )}

      <Input
        label={t('addCopy.movieTitle')}
        required
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder={t('addCopy.titlePlaceholder')}
      />
      <Input
        label={t('addCopy.vietnameseTitle')}
        value={vietnameseTitle}
        onChange={(e) => setVietnameseTitle(e.target.value)}
        placeholder={t('addCopy.vietnameseTitlePlaceholder')}
      />

      {mode === 'edit' ? (
        <NumberInput
          label={t('addCopy.releaseYear')}
          maxLength={4}
          value={releaseYear}
          onValueChange={setReleaseYear}
          placeholder="2019"
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <NumberInput
              label={t('addCopy.releaseYear')}
              maxLength={4}
              value={releaseYear}
              onValueChange={setReleaseYear}
              placeholder="2026"
            />
            <Input
              label={t('addCopy.homeCode')}
              hint={t('addCopy.homeCodeHint')}
              value={homeCode}
              onChange={(e) => setHomeCode(e.target.value)}
              placeholder="H-001"
            />
            <Input
              label={t('addCopy.catalogNumber')}
              hint={t('addCopy.catalogNumberHint')}
              value={catalogNumber}
              onChange={(e) => setCatalogNumber(e.target.value)}
              placeholder="B7074"
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FormatCombobox
              label={t('addCopy.format')}
              value={format}
              onValueChange={setFormat}
              options={formatOptions}
              placeholder="2D 25G, 4K 66G, Remux…"
            />
            <Input
              label={t('addCopy.audioSpec')}
              value={audioSpec}
              onChange={(e) => setAudioSpec(e.target.value)}
              placeholder="TrueHD 7.1.4 Dolby Atmos"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input
              label={t('addCopy.edition')}
              value={edition}
              onChange={(e) => setEdition(e.target.value)}
              placeholder="Director's Cut"
            />
            <NumberInput
              label={t('addCopy.price')}
              unit="VND"
              value={price}
              onValueChange={setPrice}
              placeholder="350000"
            />
          </div>
        </>
      )}
    </form>
  );
}

export function MovieFormDialog({
  open,
  mode,
  initialMovie,
  formatOptions = [],
  submitting,
  errorMessage,
  onOpenChange,
  onCreate,
  onUpdate,
}: {
  open: boolean;
  mode: 'create' | 'edit';
  initialMovie: MovieItemDto | null;
  formatOptions?: readonly FormatOption[];
  submitting: boolean;
  errorMessage: string | null;
  onOpenChange: (open: boolean) => void;
  onCreate: (payload: CreateMoviePayload) => void;
  onUpdate: (id: string, payload: UpdateMoviePayload) => void;
}) {
  const t = useTranslations('library');
  const tCommon = useTranslations('common');

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={mode === 'edit' ? t('editMovie.title') : t('addCopy.title')}
      description={mode === 'edit' ? t('editMovie.description') : t('addCopy.description')}
      footer={
        <>
          <Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>
            {tCommon('cancel')}
          </Button>
          <Button type="submit" form="movie-form-dialog" variant="primary" disabled={submitting}>
            {submitting
              ? mode === 'edit'
                ? t('editMovie.saving')
                : t('addCopy.saving')
              : mode === 'edit'
                ? t('editMovie.save')
                : t('addCopy.save')}
          </Button>
        </>
      }
    >
      {open && (
        <MovieFormFields
          key={`${mode}-${initialMovie?.id ?? 'new'}`}
          mode={mode}
          initialMovie={initialMovie}
          formatOptions={formatOptions}
          errorMessage={errorMessage}
          onCreate={onCreate}
          onUpdate={onUpdate}
        />
      )}
    </Dialog>
  );
}
