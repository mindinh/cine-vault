import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { FileSpreadsheet, Plus } from 'lucide-react';
import { PageHeader } from '@/components/layout/page-header';
import { Card, EmptyState, buttonVariants } from '@/components/ui';
export default async function ImportHistoryPage() {
  const t = await getTranslations('pages');
  return (
    <>
      <PageHeader title={t('importHistoryTitle')} description={t('importHistoryDescription')} />
      <Card>
        <EmptyState
          icon={<FileSpreadsheet className="size-6" />}
          title="No import records connected"
          description="Import audit records will come from the API once workbook processing is implemented."
          action={
            <Link href="/imports/new" className={buttonVariants({ variant: 'primary' })}>
              <Plus />
              Start an import
            </Link>
          }
        />
      </Card>
    </>
  );
}
