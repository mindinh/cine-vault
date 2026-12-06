import Link from 'next/link';
import { FileSpreadsheet, Plus } from 'lucide-react';
import { PageHeader } from '@/components/layout/page-header';
import { Card, EmptyState, buttonVariants } from '@/components/ui';
export default function ImportHistoryPage() {
  return (
    <>
      <PageHeader
        title="Import history"
        description="Confirmed imports will appear here with their workbook name, status and row counts."
      />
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
