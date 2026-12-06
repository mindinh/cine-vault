import { PageHeader } from '@/components/layout/page-header';
import { MovieCard } from '@/components/catalog/movie-card';
import { DiscoverNav } from '@/features/discover/discover-nav';
import { ownedMovies } from '@/features/catalog/preview-data';
export default function DiscoverPage() {
  return (
    <>
      <PageHeader
        eyebrow="Rediscover the shelf"
        title="Discover"
        description="Revisit stories in your collection and organize what to watch next."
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
