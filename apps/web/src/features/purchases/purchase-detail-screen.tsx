'use client';

import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { AuthGate } from '@/components/auth-gate';
import { PageHeader } from '@/components/layout/page-header';
import {
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui';
import { useAuth } from '@/hooks/use-auth';
import { usePurchaseDetailQuery } from '@/hooks/use-catalog';
import { formatMoneyVnd, formatShortDate } from '@/utils/format';

export function PurchaseDetailScreen({ batchId }: { batchId: string }) {
  const t = useTranslations('purchases');
  const tLib = useTranslations('library');
  const locale = useLocale();
  const { isAuthenticated } = useAuth();
  const detailQuery = usePurchaseDetailQuery(batchId, isAuthenticated);
  const batch = detailQuery.data;

  return (
    <>
      <Link
        href="/purchases"
        className="mb-5 inline-flex items-center gap-2 text-sm text-muted transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        {t('backToList')}
      </Link>

      <AuthGate>
        {detailQuery.isLoading ? (
          <Card>
            <CardContent className="py-12 text-center text-sm text-muted">
              {tLib('loading')}
            </CardContent>
          </Card>
        ) : detailQuery.isError || !batch ? (
          <Card>
            <CardContent className="py-12 text-center text-sm text-danger">
              {tLib('loadError')}
            </CardContent>
          </Card>
        ) : (
          <>
            <PageHeader
              eyebrow={t('detailEyebrow')}
              title={batch.title}
              description={[
                batch.vendor,
                formatShortDate(batch.purchasedAt, locale),
                t('copiesCount', { count: batch.copyCount }),
              ]
                .filter(Boolean)
                .join(' · ')}
            />

            <div className="mb-6 grid gap-4 sm:grid-cols-3">
              <Card>
                <CardContent className="p-4">
                  <p className="text-xs text-muted">{t('purchasedAt')}</p>
                  <p className="mt-1.5 font-mono text-sm font-medium">
                    {formatShortDate(batch.purchasedAt, locale)}
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <p className="text-xs text-muted">{t('totalPrice')}</p>
                  <p className="mt-1.5 font-mono text-sm font-semibold">
                    {formatMoneyVnd(batch.totalPrice, locale)}
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <p className="text-xs text-muted">{t('notes')}</p>
                  <p className="mt-1.5 text-sm">{batch.notes || '—'}</p>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>{t('copiesInBatch')}</CardTitle>
              </CardHeader>
              <CardContent>
                {batch.copies.length === 0 ? (
                  <EmptyState title={t('noCopiesInBatch')} />
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>{tLib('colHomeCode')}</TableHead>
                        <TableHead>{tLib('colCatalog')}</TableHead>
                        <TableHead>{tLib('colMovie')}</TableHead>
                        <TableHead>{tLib('colFormat')}</TableHead>
                        <TableHead>{tLib('colAudio')}</TableHead>
                        <TableHead>{t('colTotal')}</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {batch.copies.map((copy) => (
                        <TableRow key={copy.id}>
                          <TableCell className="font-mono text-xs text-foreground">
                            {copy.homeCode ?? '—'}
                          </TableCell>
                          <TableCell className="font-mono text-xs text-accent-foreground">
                            {copy.catalogNumber ?? '—'}
                          </TableCell>
                          <TableCell>
                            <Link
                              href={`/library/${copy.movieId}`}
                              className="font-medium hover:text-accent-foreground"
                            >
                              {copy.movieTitle}
                            </Link>
                            {copy.edition && (
                              <p className="mt-0.5 text-xs text-muted">{copy.edition}</p>
                            )}
                          </TableCell>
                          <TableCell>
                            {copy.format ? (
                              <Badge variant="blue" className="font-mono">
                                {copy.format}
                              </Badge>
                            ) : (
                              '—'
                            )}
                          </TableCell>
                          <TableCell className="font-mono text-xs text-muted">
                            {copy.audioSpec ?? '—'}
                          </TableCell>
                          <TableCell className="font-mono text-xs whitespace-nowrap">
                            {formatMoneyVnd(copy.price, locale)}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </>
        )}
      </AuthGate>
    </>
  );
}
