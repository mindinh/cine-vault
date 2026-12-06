'use client';
import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { enUS, vi } from 'react-day-picker/locale';
import { LayoutGrid, List, Plus, Search, Upload } from 'lucide-react';
import { PageHeader } from '@/components/layout/page-header';
import { MovieCard } from '@/components/catalog/movie-card';
import { CopiesTable } from '@/components/catalog/copies-table';
import {
  Badge,
  Button,
  Card,
  CardContent,
  DatePicker,
  Dialog,
  EmptyState,
  IconButton,
  Input,
  Pagination,
  Select,
  buttonVariants,
} from '@/components/ui';
import { copies, findMovie, ownedMovies } from '@/features/catalog/preview-data';
const normalize = (value: string) =>
  value
    .toLowerCase()
    .replace(/đ/g, 'd')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
export function LibraryScreen() {
  const locale = useLocale();
  const t = useTranslations('library');
  const datePickerLocale = locale === 'vi' ? vi : enUS;
  const [query, setQuery] = useState('');
  const [quality, setQuality] = useState('all');
  const [view, setView] = useState<'table' | 'grid'>('table');
  const [date, setDate] = useState('');
  const rows = useMemo(
    () =>
      copies.filter((copy) => {
        const movie = findMovie(copy.movieId);
        const search = normalize(query);
        return (
          (quality === 'all' || copy.quality === quality) &&
          normalize([movie?.title, movie?.vietnameseTitle, copy.catalogNumber].join(' ')).includes(
            search,
          )
        );
      }),
    [query, quality],
  );
  const gridMovies = ownedMovies.filter((movie) => rows.some((copy) => copy.movieId === movie.id));
  return (
    <>
      <PageHeader
        eyebrow={t('eyebrow')}
        title={t('title')}
        description={t('description')}
        actions={
          <>
            <Link href="/imports/new" className={buttonVariants({ variant: 'secondary' })}>
              <Upload />
              {t('importExcel')}
            </Link>
            <Dialog
              title={t('addCopy.title')}
              description={t('addCopy.description')}
              trigger={
                <Button variant="primary">
                  <Plus />
                  {t('addCopy.title')}
                </Button>
              }
              footer={<Button disabled>{t('addCopy.save')}</Button>}
            >
              <div className="space-y-4">
                <Input
                  label={t('addCopy.movieTitle')}
                  required
                  placeholder="Original or Vietnamese title"
                />
                <Input label={t('addCopy.catalogNumber')} hint={t('addCopy.catalogNumberHint')} />
                <Select
                  label={t('addCopy.quality')}
                  options={[
                    { value: '4K', label: '4K UHD' },
                    { value: '1080p', label: '1080p' },
                  ]}
                />
                <DatePicker
                  label={t('addCopy.purchaseDate')}
                  value={date}
                  onValueChange={setDate}
                  locale={datePickerLocale}
                />
              </div>
            </Dialog>
          </>
        }
      />
      <Card>
        <CardContent className="space-y-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <Input
              label="Search collection"
              aria-label="Search collection"
              placeholder={t('searchPlaceholder')}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              wrapperClassName="flex-1"
            />
            <Select
              className="sm:w-44"
              label="Quality filter"
              value={quality}
              onValueChange={setQuality}
              options={[
                { value: 'all', label: t('allQualities') },
                { value: '4K', label: '4K' },
                { value: 'Remux', label: 'Remux' },
                { value: '1080p', label: '1080p' },
              ]}
            />
            <div className="flex items-center gap-1">
              <IconButton
                label="Table view"
                aria-pressed={view === 'table'}
                variant={view === 'table' ? 'soft' : 'ghost'}
                onClick={() => setView('table')}
              >
                <List />
              </IconButton>
              <IconButton
                label="Grid view"
                aria-pressed={view === 'grid'}
                variant={view === 'grid' ? 'soft' : 'ghost'}
                onClick={() => setView('grid')}
              >
                <LayoutGrid />
              </IconButton>
            </div>
          </div>
          <div className="flex items-center justify-between">
            <Badge>{rows.length} copies</Badge>
            <Button size="sm" disabled title="Export will be connected to the API">
              Export .xlsx
            </Button>
          </div>
          {rows.length === 0 ? (
            <EmptyState
              icon={<Search className="size-6" />}
              title="No matching movies"
              description="Try another title, catalog number or quality."
              action={
                <Button
                  onClick={() => {
                    setQuery('');
                    setQuality('all');
                  }}
                >
                  Clear filters
                </Button>
              }
            />
          ) : view === 'table' ? (
            <CopiesTable rows={rows} />
          ) : (
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
              {gridMovies.map((movie) => (
                <MovieCard key={movie.id} movie={movie} />
              ))}
            </div>
          )}
          <Pagination page={1} pageSize={25} totalItems={rows.length} onPageChange={() => {}} />
        </CardContent>
      </Card>
    </>
  );
}
