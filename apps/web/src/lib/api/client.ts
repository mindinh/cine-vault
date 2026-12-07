import type {
  AuthMeResponse,
  CollectionDto,
  DashboardSummaryDto,
  ImportInspectResponseDto,
  ImportMapping,
  ImportPresetConfig,
  ImportPresetDto,
  ImportPreviewRowDto,
  ImportRecordDto,
  MovieCopyDto,
  MovieFacetsDto,
  MovieItemDto,
  PaginatedResponse,
  ParseImportResponseDto,
  PurchaseBatchDetailDto,
  PurchaseBatchSummaryDto,
  TmdbBatchMatchResponseDto,
  TmdbCandidateDto,
  TmdbMovieDetailDto,
  WatchlistItemDto,
} from '@cine-vault/shared';
import { authClient } from '@/lib/auth/client';

const API_BASE = (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000/api/v1').replace(
  /\/+$/,
  '',
);

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly messages: string[],
  ) {
    super(messages[0] ?? `Request failed (${status})`);
  }
}

async function getAccessToken(): Promise<string | null> {
  try {
    const result = await authClient.token();
    const token = result.data?.token;
    return typeof token === 'string' && token.length > 0 ? token : null;
  } catch {
    return null;
  }
}

function extractErrorMessages(body: unknown, fallback: string): string[] {
  if (body && typeof body === 'object' && 'message' in body) {
    const msg = (body as { message?: unknown }).message;
    if (Array.isArray(msg)) {
      const items = msg.filter((item): item is string => typeof item === 'string');
      if (items.length > 0) return items;
    }
    if (typeof msg === 'string' && msg.trim()) {
      return [msg];
    }
  }
  return [fallback];
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit & { locale?: string } = {},
): Promise<T> {
  const token = await getAccessToken();
  if (!token) {
    throw new ApiError(401, ['Authentication required.']);
  }

  const { locale = 'en', headers, ...init } = options;
  const requestHeaders = new Headers(headers);
  requestHeaders.set('Authorization', `Bearer ${token}`);
  requestHeaders.set('Accept-Language', locale);
  if (init.body && !requestHeaders.has('Content-Type')) {
    requestHeaders.set('Content-Type', 'application/json');
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: requestHeaders,
  });

  const text = await response.text();
  const parsed: unknown = text ? JSON.parse(text) : null;

  if (!response.ok) {
    throw new ApiError(
      response.status,
      extractErrorMessages(parsed, response.statusText || 'Request failed'),
    );
  }

  return parsed as T;
}

export function fetchMe(locale: string): Promise<AuthMeResponse> {
  return apiFetch<AuthMeResponse>('/auth/me', { locale });
}

export interface ListMoviesParams {
  search?: string;
  format?: string;
  year?: number;
  genre?: string;
  unenriched?: boolean;
  page?: number;
  limit?: number;
}

export function fetchMovies(
  params: ListMoviesParams,
  locale: string,
): Promise<PaginatedResponse<MovieItemDto>> {
  const query = new URLSearchParams();
  if (params.search?.trim()) query.set('search', params.search.trim());
  if (params.format && params.format !== 'all') query.set('format', params.format);
  if (params.year) query.set('year', String(params.year));
  if (params.genre && params.genre !== 'all') query.set('genre', params.genre);
  if (params.unenriched) query.set('unenriched', 'true');
  if (params.page) query.set('page', String(params.page));
  if (params.limit) query.set('limit', String(params.limit));

  const qs = query.toString();
  return apiFetch<PaginatedResponse<MovieItemDto>>(`/movies${qs ? `?${qs}` : ''}`, { locale });
}

export function fetchMovieFacets(locale: string): Promise<MovieFacetsDto> {
  return apiFetch<MovieFacetsDto>('/movies/facets', { locale });
}

export function fetchMovieById(id: string, locale: string): Promise<MovieItemDto> {
  return apiFetch<MovieItemDto>(`/movies/${encodeURIComponent(id)}`, { locale });
}

export function fetchRandomMovie(
  format: string | undefined,
  locale: string,
): Promise<{ movie: MovieItemDto | null }> {
  const qs = format && format !== 'all' ? `?format=${encodeURIComponent(format)}` : '';
  return apiFetch<{ movie: MovieItemDto | null }>(`/movies/random${qs}`, { locale });
}

export interface CreateMoviePayload {
  title: string;
  originalTitle?: string;
  vietnameseTitle?: string;
  releaseYear?: number;
  overview?: string;
  genres?: string[];
  runtimeMinutes?: number;
  homeCode?: string;
  catalogNumber?: string;
  format?: string;
  audioSpec?: string;
  edition?: string;
  rawTitle?: string;
  purchaseBatchId?: string;
  price?: number;
  fileSizeMb?: number;
  notes?: string;
}

export interface UpdateMoviePayload {
  title?: string;
  originalTitle?: string;
  vietnameseTitle?: string;
  releaseYear?: number;
  overview?: string;
  genres?: string[];
  runtimeMinutes?: number;
}

export interface CreateCopyPayload {
  homeCode?: string;
  catalogNumber?: string;
  format?: string;
  audioSpec?: string;
  edition?: string;
  rawTitle?: string;
  purchaseBatchId?: string;
  price?: number;
  fileSizeMb?: number;
  notes?: string;
}

export function createMovie(payload: CreateMoviePayload, locale: string): Promise<MovieItemDto> {
  return apiFetch<MovieItemDto>('/movies', {
    method: 'POST',
    body: JSON.stringify(payload),
    locale,
  });
}

export function updateMovie(
  id: string,
  payload: UpdateMoviePayload,
  locale: string,
): Promise<MovieItemDto> {
  return apiFetch<MovieItemDto>(`/movies/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
    locale,
  });
}

export function deleteMovie(id: string, locale: string): Promise<{ deleted: true; id: string }> {
  return apiFetch<{ deleted: true; id: string }>(`/movies/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    locale,
  });
}

export function addMovieCopy(
  movieId: string,
  payload: CreateCopyPayload,
  locale: string,
): Promise<MovieCopyDto> {
  return apiFetch<MovieCopyDto>(`/movies/${encodeURIComponent(movieId)}/copies`, {
    method: 'POST',
    body: JSON.stringify(payload),
    locale,
  });
}

export function deleteMovieCopy(
  copyId: string,
  locale: string,
): Promise<{ deleted: true; id: string }> {
  return apiFetch<{ deleted: true; id: string }>(`/movies/copies/${encodeURIComponent(copyId)}`, {
    method: 'DELETE',
    locale,
  });
}

export function fetchTmdbStatus(locale: string): Promise<{ configured: boolean }> {
  return apiFetch<{ configured: boolean }>('/tmdb/status', { locale });
}

export function searchTmdbMovies(
  query: string,
  year: number | undefined,
  locale: string,
): Promise<TmdbCandidateDto[]> {
  const params = new URLSearchParams({ query });
  if (year) params.set('year', String(year));
  return apiFetch<TmdbCandidateDto[]>(`/tmdb/search?${params.toString()}`, { locale });
}

export function fetchTmdbMovieDetails(tmdbId: number, locale: string): Promise<TmdbMovieDetailDto> {
  return apiFetch<TmdbMovieDetailDto>(`/tmdb/movies/${tmdbId}`, { locale });
}

export function enrichMovieFromTmdb(
  movieId: string,
  payload: { tmdbId: number; overwrite?: boolean },
  locale: string,
): Promise<MovieItemDto> {
  return apiFetch<MovieItemDto>(`/movies/${encodeURIComponent(movieId)}/enrich`, {
    method: 'POST',
    body: JSON.stringify(payload),
    locale,
  });
}

export function matchTmdbBatch(
  items: Array<{
    rowNumber: number;
    title: string;
    vietnameseTitle?: string | null;
    releaseYear?: number | null;
  }>,
  locale: string,
): Promise<TmdbBatchMatchResponseDto> {
  return apiFetch<TmdbBatchMatchResponseDto>('/tmdb/match-batch', {
    method: 'POST',
    body: JSON.stringify({ items }),
    locale,
  });
}

export function fetchDashboardSummary(locale: string): Promise<DashboardSummaryDto> {
  return apiFetch<DashboardSummaryDto>('/dashboard/summary', { locale });
}

export function fetchPurchases(locale: string): Promise<PurchaseBatchSummaryDto[]> {
  return apiFetch<PurchaseBatchSummaryDto[]>('/purchases', { locale });
}

export function fetchPurchaseById(id: string, locale: string): Promise<PurchaseBatchDetailDto> {
  return apiFetch<PurchaseBatchDetailDto>(`/purchases/${encodeURIComponent(id)}`, { locale });
}

export function createPurchaseBatch(
  payload: {
    title: string;
    vendor?: string;
    purchasedAt?: string;
    totalPrice?: number;
    notes?: string;
  },
  locale: string,
): Promise<PurchaseBatchSummaryDto> {
  return apiFetch<PurchaseBatchSummaryDto>('/purchases', {
    method: 'POST',
    body: JSON.stringify(payload),
    locale,
  });
}

export function deletePurchaseBatch(
  id: string,
  locale: string,
): Promise<{ deleted: true; id: string }> {
  return apiFetch<{ deleted: true; id: string }>(`/purchases/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    locale,
  });
}

export function fetchImports(locale: string): Promise<ImportRecordDto[]> {
  return apiFetch<ImportRecordDto[]>('/imports', { locale });
}

export function inspectImportWorkbook(
  payload: { fileName: string; fileBase64: string; sheetName?: string; headerRow?: number },
  locale: string,
): Promise<ImportInspectResponseDto> {
  return apiFetch<ImportInspectResponseDto>('/imports/inspect', {
    method: 'POST',
    body: JSON.stringify(payload),
    locale,
  });
}

export function parseImportWorkbook(
  payload: {
    fileName: string;
    fileBase64: string;
    sheetName?: string;
    headerRow?: number;
    sampleLimit?: number;
    mapping?: ImportMapping;
    pipelineConfig?: Partial<ImportPresetConfig>;
  },
  locale: string,
): Promise<ParseImportResponseDto> {
  return apiFetch<ParseImportResponseDto>('/imports/parse', {
    method: 'POST',
    body: JSON.stringify(payload),
    locale,
  });
}

export function fetchImportPresets(locale: string): Promise<ImportPresetDto[]> {
  return apiFetch<ImportPresetDto[]>('/imports/presets', { locale });
}

export function saveImportPreset(
  payload: { name: string; vendor?: string; config: ImportPresetConfig },
  locale: string,
): Promise<ImportPresetDto> {
  return apiFetch<ImportPresetDto>('/imports/presets', {
    method: 'POST',
    body: JSON.stringify(payload),
    locale,
  });
}

export function deleteImportPreset(
  id: string,
  locale: string,
): Promise<{ deleted: true; id: string }> {
  return apiFetch<{ deleted: true; id: string }>(`/imports/presets/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    locale,
  });
}

export function confirmImportWorkbook(
  payload: {
    fileName: string;
    batchTitle: string;
    vendor?: string;
    purchasedAt?: string;
    totalPrice?: number;
    existingBatchId?: string;
    existingImportRecordId?: string;
    skippedRowsCount?: number;
    rows: Array<
      Pick<
        ImportPreviewRowDto,
        | 'title'
        | 'rawTitle'
        | 'originalTitle'
        | 'vietnameseTitle'
        | 'releaseYear'
        | 'homeCode'
        | 'catalogNumber'
        | 'format'
        | 'audioSpec'
        | 'edition'
        | 'price'
        | 'fileSizeMb'
        | 'notes'
        | 'matchedMovieId'
        | 'tmdbId'
        | 'imdbId'
        | 'posterUrl'
        | 'backdropUrl'
        | 'tmdbRating'
        | 'overview'
        | 'genres'
        | 'runtimeMinutes'
        | 'director'
        | 'cast'
      >
    >;
  },
  locale: string,
): Promise<{ importRecord: ImportRecordDto }> {
  const clampStr = (val: string | null | undefined, max: number): string | null => {
    if (!val) return null;
    const trimmed = val.trim();
    if (!trimmed) return null;
    return trimmed.length > max ? trimmed.slice(0, max) : trimmed;
  };

  const sanitizedPayload = {
    ...payload,
    rows: payload.rows.map((row) => ({
      title: row.title.trim().slice(0, 300),
      rawTitle: clampStr(row.rawTitle, 500),
      originalTitle: clampStr(row.originalTitle, 300),
      vietnameseTitle: clampStr(row.vietnameseTitle, 300),
      releaseYear: row.releaseYear ?? null,
      homeCode: clampStr(row.homeCode, 64),
      catalogNumber: clampStr(row.catalogNumber, 64),
      format: clampStr(row.format, 100),
      audioSpec: clampStr(row.audioSpec, 200),
      edition: clampStr(row.edition, 160),
      price: row.price ?? null,
      fileSizeMb: row.fileSizeMb ?? null,
      notes: clampStr(row.notes, 1000),
      matchedMovieId: row.matchedMovieId ?? null,
      tmdbId: row.tmdbId ?? null,
      imdbId: clampStr(row.imdbId, 32),
      posterUrl: clampStr(row.posterUrl, 500),
      backdropUrl: clampStr(row.backdropUrl, 500),
      tmdbRating: row.tmdbRating ?? null,
      overview: clampStr(row.overview, 5000),
      genres: row.genres ?? [],
      runtimeMinutes: row.runtimeMinutes ?? null,
      director: clampStr(row.director, 200),
      cast: row.cast ?? [],
    })),
  };
  return apiFetch<{ importRecord: ImportRecordDto }>('/imports/confirm', {
    method: 'POST',
    body: JSON.stringify(sanitizedPayload),
    locale,
  });
}

export function fetchWatchlist(locale: string): Promise<WatchlistItemDto[]> {
  return apiFetch<WatchlistItemDto[]>('/watchlist', { locale });
}

export function addToWatchlist(
  payload: { movieId: string; priority?: string; notes?: string },
  locale: string,
): Promise<WatchlistItemDto> {
  return apiFetch<WatchlistItemDto>('/watchlist', {
    method: 'POST',
    body: JSON.stringify(payload),
    locale,
  });
}

export function removeFromWatchlist(
  id: string,
  locale: string,
): Promise<{ deleted: true; id: string }> {
  return apiFetch<{ deleted: true; id: string }>(`/watchlist/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    locale,
  });
}

export function fetchCollections(locale: string): Promise<CollectionDto[]> {
  return apiFetch<CollectionDto[]>('/collections', { locale });
}

export function createCollection(
  payload: { name: string; description?: string },
  locale: string,
): Promise<CollectionDto> {
  return apiFetch<CollectionDto>('/collections', {
    method: 'POST',
    body: JSON.stringify(payload),
    locale,
  });
}

export function addMovieToCollection(
  collectionId: string,
  movieId: string,
  locale: string,
): Promise<{ added: true; collectionId: string; movieId: string }> {
  return apiFetch<{ added: true; collectionId: string; movieId: string }>(
    `/collections/${encodeURIComponent(collectionId)}/movies`,
    {
      method: 'POST',
      body: JSON.stringify({ movieId }),
      locale,
    },
  );
}

export function removeMovieFromCollection(
  collectionId: string,
  movieId: string,
  locale: string,
): Promise<{ deleted: true; collectionId: string; movieId: string }> {
  return apiFetch<{ deleted: true; collectionId: string; movieId: string }>(
    `/collections/${encodeURIComponent(collectionId)}/movies/${encodeURIComponent(movieId)}`,
    {
      method: 'DELETE',
      locale,
    },
  );
}

export function deleteCollection(
  id: string,
  locale: string,
): Promise<{ deleted: true; id: string }> {
  return apiFetch<{ deleted: true; id: string }>(`/collections/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    locale,
  });
}

export async function downloadCopiesXlsx(
  params: { search?: string; format?: string; year?: number; genre?: string },
  locale: string,
): Promise<Blob> {
  const token = await getAccessToken();
  if (!token) {
    throw new ApiError(401, ['Authentication required.']);
  }

  const query = new URLSearchParams();
  if (params.search?.trim()) query.set('search', params.search.trim());
  if (params.format && params.format !== 'all') query.set('format', params.format);
  if (params.year) query.set('year', String(params.year));
  if (params.genre && params.genre !== 'all') query.set('genre', params.genre);
  const qs = query.toString();

  const response = await fetch(`${API_BASE}/exports/copies.xlsx${qs ? `?${qs}` : ''}`, {
    headers: {
      Authorization: `Bearer ${token}`,
      'Accept-Language': locale,
    },
  });

  if (!response.ok) {
    throw new ApiError(response.status, [response.statusText || 'Export failed']);
  }

  return response.blob();
}
