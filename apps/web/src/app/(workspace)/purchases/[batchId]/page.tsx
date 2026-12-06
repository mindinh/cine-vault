import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { PageHeader } from '@/components/layout/page-header';
import { CopiesTable } from '@/components/catalog/copies-table';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui';
import { purchases, copies, formatMoney } from '@/features/catalog/preview-data';
export function generateStaticParams() {
  return purchases.map((batch) => ({ batchId: batch.id }));
}
export default async function PurchaseDetailPage({
  params,
}: {
  params: Promise<{ batchId: string }>;
}) {
  const { batchId } = await params;
  const batch = purchases.find((item) => item.id === batchId);
  if (!batch) notFound();
  const rows = copies.filter((copy) => copy.purchaseId === batchId);
  return (
    <>
      <Link href="/purchases" className="mb-5 inline-flex items-center gap-2 text-sm text-muted">
        <ArrowLeft className="size-4" />
        Back to purchases
      </Link>
      <PageHeader
        eyebrow="Purchase details"
        title={batch.seller}
        description={batch.date + ' · ' + rows.length + ' copies'}
      />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        {[
          ['Purchase date', batch.date],
          ['Total amount', formatMoney(batch.total)],
          ['Notes', batch.notes],
        ].map(([label, value]) => (
          <Card key={label}>
            <CardContent>
              <p className="text-xs text-muted">{label}</p>
              <p className="mt-2 text-sm font-medium">{value}</p>
            </CardContent>
          </Card>
        ))}
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Copies in this purchase</CardTitle>
        </CardHeader>
        <CardContent>
          <CopiesTable rows={rows} />
        </CardContent>
      </Card>
    </>
  );
}
