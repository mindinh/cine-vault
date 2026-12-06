import { MovieDetailScreen } from '@/features/library/movie-detail-screen';

export default async function MovieDetailPage({
  params,
}: {
  params: Promise<{ movieId: string }>;
}) {
  const { movieId } = await params;
  return <MovieDetailScreen movieId={movieId} />;
}
