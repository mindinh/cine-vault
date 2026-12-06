'use client';
import { useState } from 'react';
import Link from 'next/link';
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
  const [date, setDate] = useState('');
  const [filename, setFilename] = useState('');
  return (
    <>
      <PageHeader
        eyebrow="Bring your purchases together"
        title="Import movies"
        description="Start with purchase details and the workbook supplied by your seller."
        actions={
          <Link href="/imports/history" className={buttonVariants({ variant: 'secondary' })}>
            Import history
          </Link>
        }
      />
      <ol aria-label="Import steps" className="mb-6 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {['Purchase & upload', 'Column mapping', 'Review rows', 'Confirmation'].map(
          (step, index) => (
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
          ),
        )}
      </ol>
      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <Card>
          <CardHeader>
            <CardTitle>Purchase details</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-5 sm:grid-cols-2">
            <DatePicker label="Purchase date" value={date} onValueChange={setDate} required />
            <Input label="Seller" placeholder="Seller or store name" />
            <Input label="Total amount" type="number" min={0} placeholder="Optional" />
            <Input label="Currency" value="VND" readOnly />
            <Textarea
              label="Purchase notes"
              wrapperClassName="sm:col-span-2"
              placeholder="Any details you would like to keep…"
            />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Excel workbook</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-col items-center rounded-panel border border-dashed border-border-strong bg-canvas p-6 text-center">
              <FileSpreadsheet className="mb-3 size-8 text-brand" />
              <p className="text-sm font-medium">Choose a purchase list</p>
              <p className="mt-1 text-xs text-muted">.xlsx · up to 10 MB / 5,000 rows</p>
            </div>
            <Input
              label="Workbook file"
              type="file"
              accept=".xlsx"
              onChange={(event) => setFilename(event.target.files?.[0]?.name ?? '')}
            />
            {filename && <Badge variant="blue">{filename}</Badge>}
            <p className="text-xs leading-5 text-muted">
              File selection is local only. Upload, worksheet parsing, mapping and confirmation are
              not connected yet.
            </p>
            <Button className="w-full" variant="primary" disabled>
              Continue to mapping
            </Button>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
