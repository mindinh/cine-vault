'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { enUS, vi } from 'react-day-picker/locale';
import { FileSpreadsheet } from 'lucide-react';
import { PageHeader } from '@/components/layout/page-header';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  DatePicker,
  Input,
  Textarea,
  buttonVariants,
} from '@/components/ui';

export function ImportScreen() {
  const locale = useLocale();
  const t = useTranslations('imports');
  const [date, setDate] = useState('');
  const [filename, setFilename] = useState('');
  const datePickerLocale = locale === 'vi' ? vi : enUS;
  const steps = [t('step1'), t('step2'), t('step3'), t('step4')];

  return (
    <>
      <PageHeader
        eyebrow={t('eyebrow')}
        title={t('title')}
        description={t('description')}
        actions={
          <Link href="/imports/history" className={buttonVariants({ variant: 'secondary' })}>
            {t('history')}
          </Link>
        }
      />
      <ol aria-label={t('stepsLabel')} className="mb-6 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {steps.map((step, index) => (
          <li
            key={step}
            aria-current={index === 0 ? 'step' : undefined}
            className={
              'rounded-control border px-3 py-3 text-xs ' +
              (index === 0
                ? 'border-accent-border bg-accent-soft text-accent-foreground'
                : 'border-border text-muted')
            }
          >
            <span className="mr-2 font-mono">{index + 1}.</span>
            {step}
          </li>
        ))}
      </ol>
      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <Card>
          <CardHeader>
            <CardTitle>{t('purchaseDetails')}</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-5 sm:grid-cols-2">
            <DatePicker
              label={t('purchaseDate')}
              value={date}
              onValueChange={setDate}
              locale={datePickerLocale}
              required
            />
            <Input label={t('seller')} placeholder={t('sellerPlaceholder')} />
            <Input label={t('totalAmount')} type="number" min={0} placeholder={t('optional')} />
            <Input label={t('currency')} value="VND" readOnly />
            <Textarea
              label={t('purchaseNotes')}
              wrapperClassName="sm:col-span-2"
              placeholder={t('notesPlaceholder')}
            />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>{t('workbookTitle')}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-col items-center rounded-panel border border-dashed border-border-strong bg-canvas p-6 text-center">
              <FileSpreadsheet className="mb-3 size-8 text-brand" />
              <p className="text-sm font-medium">{t('choosePurchaseList')}</p>
              <p className="mt-1 text-xs text-muted">{t('workbookLimits')}</p>
            </div>
            <Input
              label={t('workbookFile')}
              type="file"
              accept=".xlsx"
              onChange={(event) => setFilename(event.target.files?.[0]?.name ?? '')}
            />
            {filename && <Badge variant="blue">{filename}</Badge>}
            <p className="text-xs leading-5 text-muted">{t('localOnlyNote')}</p>
            <Button className="w-full" variant="primary" disabled>
              {t('continueToMapping')}
            </Button>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
