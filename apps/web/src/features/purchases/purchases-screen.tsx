'use client';

import Link from 'next/link';
import type { PurchaseBatchSummaryDto } from '@cine-vault/shared';
import { type FormEvent, useState } from 'react';
import { ArrowUpRight, Disc3, Plus, Receipt, Trash2, Upload, Wallet } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { AuthGate } from '@/components/auth-gate';
import { PageHeader } from '@/components/layout/page-header';
import {
  Button,
  buttonVariants,
  Card,
  CardContent,
  ConfirmDialog,
  DatePicker,
  Dialog,
  EmptyState,
  Input,
  NumberInput,
  StatCard,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TableSkeleton,
  Textarea,
} from '@/components/ui';
import { useAuth } from '@/hooks/use-auth';
import { usePurchaseMutations, usePurchasesQuery } from '@/hooks/use-catalog';
import { formatMoneyVnd, formatShortDate } from '@/utils/format';

function getTodayDayString() {
  const now = new Date();
  return [
    String(now.getFullYear()).padStart(4, '0'),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0'),
  ].join('-');
}

export function PurchasesScreen() {
  const t = useTranslations('purchases');
  const tLib = useTranslations('library');
  const tCommon = useTranslations('common');
  const locale = useLocale();
  const { isAuthenticated, isAdmin } = useAuth();

  const purchasesQuery = usePurchasesQuery(isAuthenticated);
  const { createMutation, deleteMutation } = usePurchaseMutations();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [deletingBatch, setDeletingBatch] = useState<PurchaseBatchSummaryDto | null>(null);
  const [title, setTitle] = useState('');
  const [vendor, setVendor] = useState('');
  const [purchasedAt, setPurchasedAt] = useState(getTodayDayString);
  const [totalPrice, setTotalPrice] = useState('');
  const [notes, setNotes] = useState('');

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    const parsedTotal = totalPrice.trim() ? Number(totalPrice.trim()) : undefined;

    await createMutation.mutateAsync({
      title: title.trim(),
      vendor: vendor.trim() || undefined,
      purchasedAt: purchasedAt ? new Date(`${purchasedAt}T12:00:00`).toISOString() : undefined,
      totalPrice: Number.isFinite(parsedTotal) ? parsedTotal : undefined,
      notes: notes.trim() || undefined,
    });

    setDialogOpen(false);
    setTitle('');
    setVendor('');
    setTotalPrice('');
    setNotes('');
  }

  const batches = purchasesQuery.data ?? [];
  const totalCopies = batches.reduce((sum, b) => sum + b.copyCount, 0);
  const totalSpend = batches.reduce((sum, b) => sum + (b.totalPrice ?? 0), 0);

  return (
    <>
      <PageHeader
        eyebrow={t('eyebrow')}
        title={t('title')}
        description={t('description')}
        actions={
          isAuthenticated && isAdmin ? (
            <div className="flex flex-wrap gap-2">
              <Link
                href="/imports/new"
                className={buttonVariants({ variant: 'secondary', shape: 'pill' })}
              >
                <Upload className="size-4" />
                {tLib('importExcel')}
              </Link>
              <Button variant="primary" shape="pill" onClick={() => setDialogOpen(true)}>
                <Plus className="size-4" />
                {t('newBatch')}
              </Button>
            </div>
          ) : undefined
        }
      />

      <AuthGate>
        <div className="space-y-6">
          {!purchasesQuery.isLoading && batches.length > 0 && (
            <div className="grid gap-4 sm:grid-cols-3">
              <StatCard
                label={t('totalBatches')}
                value={String(batches.length)}
                icon={<Receipt />}
              />
              <StatCard label={t('totalCopies')} value={String(totalCopies)} icon={<Disc3 />} />
              <StatCard
                label={t('totalSpend')}
                value={formatMoneyVnd(totalSpend, locale)}
                icon={<Wallet />}
              />
            </div>
          )}

          <Card>
            <CardContent>
              {purchasesQuery.isLoading ? (
                <TableSkeleton rows={5} />
              ) : purchasesQuery.isError ? (
                <p className="py-12 text-center text-sm text-danger">{tLib('loadError')}</p>
              ) : batches.length === 0 ? (
                <EmptyState
                  title={t('emptyTitle')}
                  description={t('emptyDescription')}
                  action={
                    isAdmin ? (
                      <Button variant="primary" shape="pill" onClick={() => setDialogOpen(true)}>
                        <Plus className="size-4" />
                        {t('newBatch')}
                      </Button>
                    ) : undefined
                  }
                />
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t('colDate')}</TableHead>
                      <TableHead>{t('colBatch')}</TableHead>
                      <TableHead>{t('colVendor')}</TableHead>
                      <TableHead>{t('colCopies')}</TableHead>
                      <TableHead>{t('colTotal')}</TableHead>
                      <TableHead className="text-right">{tLib('colActions')}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {batches.map((batch) => (
                      <TableRow key={batch.id}>
                        <TableCell className="font-mono text-xs whitespace-nowrap text-muted">
                          {formatShortDate(batch.purchasedAt, locale)}
                        </TableCell>
                        <TableCell className="min-w-44 font-medium">
                          <Link
                            href={`/purchases/${batch.id}`}
                            className="inline-flex items-center gap-1.5 text-foreground hover:text-accent-foreground"
                          >
                            <Receipt className="size-3.5 text-muted" />
                            {batch.title}
                          </Link>
                        </TableCell>
                        <TableCell className="text-sm text-muted">{batch.vendor ?? '—'}</TableCell>
                        <TableCell className="font-mono text-xs">{batch.copyCount}</TableCell>
                        <TableCell className="font-mono text-xs whitespace-nowrap">
                          {formatMoneyVnd(batch.totalPrice, locale)}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="inline-flex items-center justify-end gap-1">
                            <Link
                              href={`/purchases/${batch.id}`}
                              aria-label={batch.title}
                              className={buttonVariants({ variant: 'ghost', size: 'icon' })}
                            >
                              <ArrowUpRight className="size-4" />
                            </Link>
                            {isAdmin && (
                              <Button
                                variant="ghost"
                                size="icon"
                                disabled={deleteMutation.isPending}
                                aria-label={`${tCommon('delete')} ${batch.title}`}
                                onClick={() => setDeletingBatch(batch)}
                                className="text-danger hover:bg-danger-soft hover:text-danger"
                              >
                                <Trash2 className="size-4" />
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </div>

        <Dialog
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          title={t('newBatch')}
          footer={
            <>
              <Button type="button" variant="secondary" onClick={() => setDialogOpen(false)}>
                {tCommon('cancel')}
              </Button>
              <Button
                type="submit"
                form="new-batch-form"
                variant="primary"
                shape="pill"
                disabled={createMutation.isPending}
              >
                {createMutation.isPending ? tCommon('saving') : tCommon('save')}
              </Button>
            </>
          }
        >
          <form id="new-batch-form" onSubmit={handleCreate} className="space-y-4">
            <Input
              label={t('batchTitle')}
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t('batchTitlePlaceholder')}
            />
            <Input
              label={t('vendor')}
              value={vendor}
              onChange={(e) => setVendor(e.target.value)}
              placeholder={t('vendorPlaceholder')}
            />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <DatePicker
                label={t('purchasedAt')}
                value={purchasedAt}
                onValueChange={setPurchasedAt}
              />
              <NumberInput
                label={t('totalPrice')}
                unit="VND"
                value={totalPrice}
                onValueChange={setTotalPrice}
                placeholder="1500000"
              />
            </div>
            <Textarea
              label={t('notes')}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
            />
          </form>
        </Dialog>

        <ConfirmDialog
          open={Boolean(deletingBatch)}
          onOpenChange={(open) => {
            if (!open) setDeletingBatch(null);
          }}
          title={t('confirmDeleteTitle')}
          description={t('confirmDeleteDescription', { title: deletingBatch?.title ?? '' })}
          confirmLabel={deleteMutation.isPending ? tCommon('deleting') : tCommon('delete')}
          cancelLabel={tCommon('cancel')}
          loading={deleteMutation.isPending}
          onConfirm={async () => {
            if (!deletingBatch) return;
            await deleteMutation.mutateAsync(deletingBatch.id);
            setDeletingBatch(null);
          }}
        />
      </AuthGate>
    </>
  );
}
