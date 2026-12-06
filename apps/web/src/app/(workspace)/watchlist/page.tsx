import { getTranslations } from 'next-intl/server';
import { PageHeader } from '@/components/layout/page-header';
import { MovieCard } from '@/components/catalog/movie-card';
import { DiscoverNav } from '@/features/discover/discover-nav';
import { Button } from '@/components/ui';
import { movies } from '@/features/catalog/preview-data';
export default async function WatchlistPage() {
  const t = await getTranslations('pages');
  return (
    <>
      <PageHeader
        title={t('watchlistTitle')}
        description={t('watchlistDescription')}
        actions={<Button disabled>Add to watchlist</Button>}
      />
      <DiscoverNav />
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
        {movies
          .filter((movie) => ['arrival', 'spirited-away', 'inception'].includes(movie.id))
          .map((movie) => (
            <MovieCard
              key={movie.id}
              movie={movie}
              badge={movie.id === 'arrival' ? 'To buy' : 'To watch'}
            />
          ))}
      </div>
      <p className="mt-5 text-xs text-muted">
        Watchlist editing will be connected to the API later.
      </p>
    </>
  );
}
