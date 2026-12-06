import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { Plus } from 'lucide-react';
import { PageHeader } from '@/components/layout/page-header';
import { PurchasesTable } from '@/features/purchases/purchases-table';
import { Card, CardContent, buttonVariants } from '@/components/ui';
export default async function PurchasesPage() {
  const t = await getTranslations('pages');
  return (
    <>
      <PageHeader
        eyebrow="Purchase journal"
        title={t('purchasesTitle')}
        description={t('purchasesDescription')}
        actions={
          <Link href="/imports/new" className={buttonVariants({ variant: 'primary' })}>
            <Plus />
            New purchase / import
          </Link>
        }
      />
      <Card>
        <CardContent>
          <PurchasesTable />
        </CardContent>
      </Card>
    </>
  );
}
