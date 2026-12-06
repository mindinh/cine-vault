'use client';

import Link from 'next/link';
import { ArrowLeft, FileSpreadsheet } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { AuthGate } from '@/components/auth-gate';
import { PageHeader } from '@/components/layout/page-header';
import {
  Badge,
  buttonVariants,
  Card,
  CardContent,
  EmptyState,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TableSkeleton,
} from '@/components/ui';
import { useAuth } from '@/hooks/use-auth';
import { useImportsQuery } from '@/hooks/use-catalog';
import { formatShortDate } from '@/utils/format';

export function ImportHistoryScreen() {
  const t = useTranslations('imports');
  const tLib = useTranslations('library');
  const locale = useLocale();
  const { isAuthenticated } = useAuth();
  const importsQuery = useImportsQuery(isAuthenticated);
  const records = importsQuery.data ?? [];

  return (
    <>
      <PageHeader
        eyebrow={t('eyebrow')}
        title={t('historyTitle')}
        description={t('historyDescription')}
        actions={
          <Link
            href="/imports/new"
            className={buttonVariants({ variant: 'secondary', shape: 'pill' })}
          >
            <ArrowLeft className="size-4" />
            {t('title')}
          </Link>
        }
      />

      <AuthGate>
        <Card>
          <CardContent>
            {importsQuery.isLoading ? (
              <TableSkeleton rows={5} />
            ) : importsQuery.isError ? (
              <p className="py-12 text-center text-sm text-danger">{tLib('loadError')}</p>
            ) : records.length === 0 ? (
              <EmptyState title={t('historyEmpty')} />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Workbook</TableHead>
                    <TableHead>Purchase batch</TableHead>
                    <TableHead>New movies</TableHead>
                    <TableHead>Copies</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {records.map((rec) => (
                    <TableRow key={rec.id}>
                      <TableCell className="font-mono text-xs whitespace-nowrap text-muted">
                        {formatShortDate(rec.createdAt, locale)}
                      </TableCell>
                      <TableCell className="font-medium">
                        <span className="inline-flex items-center gap-1.5">
                          <FileSpreadsheet className="size-4 text-accent-foreground" />
                          {rec.fileName}
                        </span>
                      </TableCell>
                      <TableCell className="text-sm">
                        {rec.purchaseBatchId && rec.purchaseBatchTitle ? (
                          <Link
                            href={`/purchases/${rec.purchaseBatchId}`}
                            className="text-accent-foreground underline underline-offset-4"
                          >
                            {rec.purchaseBatchTitle}
                          </Link>
                        ) : (
                          '—'
                        )}
                      </TableCell>
                      <TableCell className="font-mono text-xs">{rec.createdMovies}</TableCell>
                      <TableCell className="font-mono text-xs">{rec.createdCopies}</TableCell>
                      <TableCell>
                        <Badge variant="success">{rec.status}</Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </AuthGate>
    </>
  );
}
