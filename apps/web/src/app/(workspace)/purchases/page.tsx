import Link from 'next/link';
import { Plus } from 'lucide-react';
import { PageHeader } from '@/components/layout/page-header';
import { PurchasesTable } from '@/features/purchases/purchases-table';
import { Card, CardContent, buttonVariants } from '@/components/ui';
export default function PurchasesPage() {
  return (
    <>
      <PageHeader
        eyebrow="Purchase journal"
        title="Purchases"
        description="Keep the date, seller and provenance of each addition together."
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
