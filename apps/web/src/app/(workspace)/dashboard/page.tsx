import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { ArrowUpRight, Film, HardDrive, Receipt, Layers } from 'lucide-react';
import { PageHeader } from '@/components/layout/page-header';
import { MovieCard } from '@/components/catalog/movie-card';
import { Card, CardContent, CardHeader, CardTitle, buttonVariants } from '@/components/ui';
import { PurchasesTable } from '@/features/purchases/purchases-table';
import { copies, ownedMovies, purchases, formatMoney } from '@/features/catalog/preview-data';
export default async function DashboardPage() {
  const t = await getTranslations('pages');
  const metrics = [
    { label: 'Distinct movies', value: ownedMovies.length, icon: Film },
    { label: 'Owned copies', value: copies.length, icon: Layers },
    {
      label: 'Purchase totals',
      value: formatMoney(purchases.reduce((sum, batch) => sum + batch.total, 0)),
      icon: Receipt,
    },
    {
      label: 'Recorded storage',
      value: copies.reduce((sum, copy) => sum + copy.sizeGb, 0).toFixed(1) + ' GB',
      icon: HardDrive,
    },
  ];
  return (
    <>
      <PageHeader
        eyebrow="A little overview"
        title={t('dashboardTitle')}
        description={t('dashboardDescription')}
        actions={
          <Link href="/library" className={buttonVariants({ variant: 'primary' })}>
            Explore library
            <ArrowUpRight />
          </Link>
        }
      />
      <div className="mb-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {metrics.map((metric) => (
          <Card key={metric.label}>
            <CardContent>
              <p className="flex items-center justify-between text-xs text-muted">
                {metric.label}
                <metric.icon className="size-4 text-brand" />
              </p>
              <p className="mt-4 text-2xl font-semibold tracking-tight">{metric.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>
      <div className="mb-7 flex items-center justify-between">
        <h2 className="text-lg font-semibold">On your shelf</h2>
        <Link href="/library" className="text-sm text-accent-foreground">
          View all
        </Link>
      </div>
      <div className="mb-7 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {ownedMovies.slice(0, 4).map((movie) => (
          <MovieCard key={movie.id} movie={movie} />
        ))}
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Recent purchases</CardTitle>
        </CardHeader>
        <CardContent>
          <PurchasesTable />
        </CardContent>
      </Card>
    </>
  );
}
