import type { MovieCopyDto, MovieItemDto } from '@cine-vault/shared';

export const MOVIE_WITH_COPIES_INCLUDE = {
  copies: {
    include: {
      purchaseBatch: { select: { title: true } },
    },
    orderBy: { createdAt: 'desc' as const },
  },
} as const;

interface RawMovieCopy {
  id: string;
  movieId: string;
  purchaseBatchId?: string | null;
  homeCode?: string | null;
  catalogNumber: string | null;
  format: string | null;
  audioSpec?: string | null;
  edition: string | null;
  rawTitle?: string | null;
  price?: number | null;
  fileSizeMb?: number | null;
  notes: string | null;
  createdAt: Date | string;
  purchaseBatch?: { title: string } | null;
}

interface RawMovie {
  id: string;
  title: string;
  originalTitle?: string | null;
  vietnameseTitle: string | null;
  releaseYear: number | null;
  overview?: string | null;
  genres?: string[];
  runtimeMinutes?: number | null;
  posterKey?: string | null;
  tmdbId?: number | null;
  imdbId?: string | null;
  posterUrl?: string | null;
  backdropUrl?: string | null;
  tmdbRating?: number | null;
  director?: string | null;
  cast?: string[];
  enrichedAt?: Date | string | null;
  createdAt: Date | string;
  updatedAt: Date | string;
  copies?: RawMovieCopy[];
}

function toIsoString(value: Date | string | undefined): string {
  if (!value) {
    return new Date(0).toISOString();
  }
  return typeof value === 'string' ? value : value.toISOString();
}

export function serializeMovieCopy(copy: RawMovieCopy): MovieCopyDto {
  return {
    id: copy.id,
    movieId: copy.movieId,
    purchaseBatchId: copy.purchaseBatchId ?? null,
    purchaseBatchTitle: copy.purchaseBatch?.title ?? null,
    homeCode: copy.homeCode ?? null,
    catalogNumber: copy.catalogNumber,
    format: copy.format,
    audioSpec: copy.audioSpec ?? null,
    edition: copy.edition,
    rawTitle: copy.rawTitle ?? null,
    price: copy.price ?? null,
    fileSizeMb: copy.fileSizeMb ?? null,
    notes: copy.notes,
    createdAt: toIsoString(copy.createdAt),
  };
}

export function serializeMovie(movie: RawMovie): MovieItemDto {
  return {
    id: movie.id,
    title: movie.title,
    originalTitle: movie.originalTitle ?? null,
    vietnameseTitle: movie.vietnameseTitle,
    releaseYear: movie.releaseYear,
    overview: movie.overview ?? null,
    genres: Array.isArray(movie.genres) ? movie.genres : [],
    runtimeMinutes: movie.runtimeMinutes ?? null,
    posterKey: movie.posterKey ?? null,
    tmdbId: movie.tmdbId ?? null,
    imdbId: movie.imdbId ?? null,
    posterUrl: movie.posterUrl ?? null,
    backdropUrl: movie.backdropUrl ?? null,
    tmdbRating: movie.tmdbRating ?? null,
    director: movie.director ?? null,
    cast: Array.isArray(movie.cast) ? movie.cast : [],
    enrichedAt: movie.enrichedAt ? toIsoString(movie.enrichedAt) : null,
    createdAt: toIsoString(movie.createdAt),
    updatedAt: toIsoString(movie.updatedAt),
    copies: Array.isArray(movie.copies) ? movie.copies.map(serializeMovieCopy) : [],
  };
}
