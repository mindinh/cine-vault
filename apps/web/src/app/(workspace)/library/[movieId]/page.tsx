import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { PageHeader } from '@/components/layout/page-header';
import { CopiesTable } from '@/components/catalog/copies-table';
import { MovieCard } from '@/components/catalog/movie-card';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
} from '@/components/ui';
import { findMovie, movies, copies } from '@/features/catalog/preview-data';
export function generateStaticParams() {
  return movies.map((movie) => ({ movieId: movie.id }));
}
export default async function MovieDetailPage({
  params,
}: {
  params: Promise<{ movieId: string }>;
}) {
  const { movieId } = await params;
  const movie = findMovie(movieId);
  if (!movie) notFound();
  const versions = copies.filter((copy) => copy.movieId === movieId);
  return (
    <>
      <Link
        href="/library"
        className="mb-5 inline-flex items-center gap-2 text-sm text-muted hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        Back to library
      </Link>
      <PageHeader
        eyebrow="Movie details"
        title={movie.title}
        description={[movie.vietnameseTitle, movie.year, movie.genre, movie.runtime + ' min']
          .filter(Boolean)
          .join(' · ')}
        actions={<Button disabled>Edit metadata</Button>}
      />
      <div className="grid gap-6 md:grid-cols-[15rem_1fr]">
        <div>
          <MovieCard movie={movie} badge={versions.length + ' owned copies'} />
        </div>
        <Card>
          <CardContent className="space-y-5">
            <div className="flex flex-wrap gap-2">
              <Badge variant="brown">{movie.genre}</Badge>
              <Badge>Unwatched</Badge>
              <Badge variant="blue">{movie.year}</Badge>
            </div>
            <h2 className="text-lg font-semibold">Overview</h2>
            <p className="text-sm leading-7 text-muted">{movie.overview}</p>
            <p className="text-xs text-muted">
              Metadata editing and watch state will be connected in a later step.
            </p>
          </CardContent>
        </Card>
      </div>
      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Owned copies</CardTitle>
        </CardHeader>
        <CardContent>
          {versions.length ? (
            <CopiesTable rows={versions} showPurchase />
          ) : (
            <EmptyState
              title="No owned copies yet"
              description="This movie can remain on your watchlist before a copy is purchased."
            />
          )}
        </CardContent>
      </Card>
    </>
  );
}
