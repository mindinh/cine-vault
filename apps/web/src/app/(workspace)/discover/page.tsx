import { getTranslations } from 'next-intl/server';
import { PageHeader } from '@/components/layout/page-header';
import { MovieCard } from '@/components/catalog/movie-card';
import { DiscoverNav } from '@/features/discover/discover-nav';
import { ownedMovies } from '@/features/catalog/preview-data';
export default async function DiscoverPage() {
  const t = await getTranslations('pages');
  return (
    <>
      <PageHeader
        eyebrow="Rediscover the shelf"
        title={t('discoverTitle')}
        description={t('discoverDescription')}
      />
      <DiscoverNav />
      <h2 className="mb-4 text-lg font-semibold">A few from your collection</h2>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
        {ownedMovies.map((movie) => (
          <MovieCard key={movie.id} movie={movie} />
        ))}
      </div>
      <p className="mt-5 text-xs text-muted">
        This selection uses the sample catalog. TMDB metadata enrichment is a later step.
      </p>
    </>
  );
}
