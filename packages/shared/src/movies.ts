export interface MovieCopyDto {
  id: string;
  movieId: string;
  purchaseBatchId: string | null;
  purchaseBatchTitle: string | null;
  homeCode: string | null;
  catalogNumber: string | null;
  format: string | null;
  audioSpec: string | null;
  edition: string | null;
  rawTitle: string | null;
  price: number | null;
  fileSizeMb: number | null;
  notes: string | null;
  createdAt: string;
}

export interface MovieItemDto {
  id: string;
  title: string;
  originalTitle: string | null;
  vietnameseTitle: string | null;
  releaseYear: number | null;
  overview: string | null;
  genres: string[];
  runtimeMinutes: number | null;
  posterKey: string | null;
  tmdbId: number | null;
  imdbId: string | null;
  posterUrl: string | null;
  backdropUrl: string | null;
  tmdbRating: number | null;
  director: string | null;
  cast: string[];
  enrichedAt: string | null;
  createdAt: string;
  updatedAt: string;
  copies: MovieCopyDto[];
}

export interface MovieFacetsDto {
  formats: Array<{ value: string; count: number }>;
  years: number[];
  genres: string[];
}

export interface TmdbCandidateDto {
  tmdbId: number;
  title: string;
  originalTitle: string | null;
  releaseYear: number | null;
  overview: string | null;
  posterUrl: string | null;
  tmdbRating: number | null;
}

export interface TmdbMovieDetailDto {
  tmdbId: number;
  imdbId: string | null;
  title: string;
  originalTitle: string | null;
  vietnameseTitle: string | null;
  releaseYear: number | null;
  overview: string | null;
  genres: string[];
  runtimeMinutes: number | null;
  posterUrl: string | null;
  backdropUrl: string | null;
  tmdbRating: number | null;
  director: string | null;
  cast: string[];
}

export interface TmdbBatchMatchRowResultDto {
  rowNumber: number;
  status: 'exact' | 'ambiguous' | 'not_found';
  selected: TmdbMovieDetailDto | null;
  candidates: TmdbCandidateDto[];
}

export interface TmdbBatchMatchResponseDto {
  results: TmdbBatchMatchRowResultDto[];
  tmdbRequestsCount: number;
}

export interface PaginatedResponse<T> {
  items: T[];
  page: number;
  limit: number;
  total: number;
}
