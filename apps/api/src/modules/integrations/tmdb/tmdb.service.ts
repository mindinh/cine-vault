import type {
  MovieItemDto,
  TmdbBatchMatchResponseDto,
  TmdbBatchMatchRowResultDto,
  TmdbCandidateDto,
  TmdbMovieDetailDto,
} from '@cine-vault/shared';
import {
  BadGatewayException,
  Injectable,
  NotFoundException,
  Optional,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { I18nContext, I18nService } from 'nestjs-i18n';
import { PrismaService } from '../../../database/prisma.service';
import { MOVIE_WITH_COPIES_INCLUDE, serializeMovie } from '../../movies/movie.serializer';
import { normalizeSearchText } from '../../movies/movies.service';
import type { MatchBatchItemDto } from './dto/match-batch.dto';

const TMDB_BASE_URL = 'https://api.themoviedb.org/3';
const TMDB_IMAGE_BASE = 'https://image.tmdb.org/t/p';
const TMDB_TIMEOUT_MS = 8000;

interface TmdbSearchApiResult {
  id: number;
  title?: string;
  original_title?: string;
  release_date?: string;
  overview?: string;
  poster_path?: string | null;
  vote_average?: number;
}

interface TmdbSearchApiResponse {
  results?: TmdbSearchApiResult[];
}

interface TmdbTranslationItem {
  iso_3166_1?: string;
  iso_639_1?: string;
  data?: {
    title?: string;
    overview?: string;
  };
}

interface TmdbMovieApiResponse {
  id: number;
  imdb_id?: string | null;
  title?: string;
  original_title?: string;
  release_date?: string;
  overview?: string;
  genres?: Array<{ id: number; name: string }>;
  runtime?: number | null;
  poster_path?: string | null;
  backdrop_path?: string | null;
  vote_average?: number;
  external_ids?: { imdb_id?: string | null };
  credits?: {
    crew?: Array<{ job?: string; name?: string }>;
    cast?: Array<{ name?: string; order?: number }>;
  };
  translations?: {
    translations?: TmdbTranslationItem[];
  };
}

function parseReleaseYear(releaseDate?: string): number | null {
  if (!releaseDate || releaseDate.length < 4) return null;
  const parsed = Number.parseInt(releaseDate.slice(0, 4), 10);
  return Number.isFinite(parsed) && parsed >= 1800 ? parsed : null;
}

function roundRating(value?: number): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) return null;
  return Math.round(value * 10) / 10;
}

function buildImageUrl(
  path: string | null | undefined,
  size: 'w342' | 'w500' | 'w1280',
): string | null {
  if (!path) return null;
  return `${TMDB_IMAGE_BASE}/${size}${path.startsWith('/') ? path : `/${path}`}`;
}

@Injectable()
export class TmdbService {
  constructor(
    @Optional() private readonly configService?: ConfigService,
    @Optional() private readonly prisma?: PrismaService,
    @Optional() private readonly i18n?: I18nService,
  ) {}

  private getToken(): string | null {
    const token =
      this.configService?.get<string>('TMDB_API_TOKEN')?.trim() ||
      this.configService?.get<string>('TMDB_API_KEY')?.trim() ||
      process.env.TMDB_API_TOKEN?.trim() ||
      process.env.TMDB_API_KEY?.trim() ||
      '';
    return token.length > 0 ? token : null;
  }

  isConfigured(): boolean {
    return this.getToken() !== null;
  }

  private requireToken(): string {
    const token = this.getToken();
    if (!token) {
      const lang = I18nContext.current()?.lang;
      const msg = this.i18n
        ? this.i18n.t('common.tmdbNotConfigured', { lang })
        : 'TMDB API token is not configured.';
      throw new ServiceUnavailableException(msg);
    }
    return token;
  }

  private requirePrisma(): PrismaService {
    if (!this.prisma) {
      throw new ServiceUnavailableException('PrismaService is not available.');
    }
    this.prisma.ensureConfigured();
    return this.prisma;
  }

  private async tmdbGet<T>(
    path: string,
    params: Record<string, string | number | undefined>,
    counter?: { count: number },
  ): Promise<T> {
    const token = this.requireToken();
    const isJwtBearer = token.includes('.');

    const url = new URL(`${TMDB_BASE_URL}${path}`);
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && String(value).length > 0) {
        url.searchParams.set(key, String(value));
      }
    }
    if (!isJwtBearer) {
      url.searchParams.set('api_key', token);
    }

    const headers: Record<string, string> = { Accept: 'application/json' };
    if (isJwtBearer) {
      headers.Authorization = `Bearer ${token}`;
    }

    let lastError: unknown;
    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        if (counter) counter.count += 1;
        const res = await fetch(url.toString(), {
          headers,
          signal: AbortSignal.timeout(TMDB_TIMEOUT_MS),
        });
        if (res.status === 429 || res.status >= 500) {
          lastError = new Error(`TMDB HTTP ${res.status}`);
          if (attempt === 0) {
            await new Promise((r) => setTimeout(r, 500));
            continue;
          }
          throw new BadGatewayException(`TMDB request failed (${res.status}).`);
        }
        if (res.status === 404) {
          throw new NotFoundException('TMDB movie not found.');
        }
        if (!res.ok) {
          throw new BadGatewayException(`TMDB request failed (${res.status}).`);
        }
        return (await res.json()) as T;
      } catch (err) {
        lastError = err;
        if (err instanceof NotFoundException || err instanceof BadGatewayException) {
          throw err;
        }
        if (attempt === 0) {
          await new Promise((r) => setTimeout(r, 500));
          continue;
        }
      }
    }

    throw new BadGatewayException(
      lastError instanceof Error ? lastError.message : 'TMDB service is temporarily unavailable.',
    );
  }

  async searchMovies(
    query: string,
    year?: number,
    counter?: { count: number },
  ): Promise<TmdbCandidateDto[]> {
    const trimmed = query.trim();
    if (!trimmed) return [];

    const viRes = await this.tmdbGet<TmdbSearchApiResponse>(
      '/search/movie',
      {
        query: trimmed,
        year,
        language: 'vi-VN',
        include_adult: 'false',
      },
      counter,
    );

    let rawResults = viRes.results ?? [];
    if (rawResults.length === 0 && year !== undefined) {
      const fallbackYear = await this.tmdbGet<TmdbSearchApiResponse>(
        '/search/movie',
        {
          query: trimmed,
          language: 'vi-VN',
          include_adult: 'false',
        },
        counter,
      );
      rawResults = fallbackYear.results ?? [];
    }

    const normQuery = normalizeSearchText(trimmed);

    const scored = rawResults.map((item) => {
      const itemYear = parseReleaseYear(item.release_date);
      const normTitle = normalizeSearchText(item.title || '');
      const normOrig = normalizeSearchText(item.original_title || '');
      let score = 0;
      if (normTitle === normQuery || normOrig === normQuery) score += 100;
      else if (normTitle.includes(normQuery) || normOrig.includes(normQuery)) score += 50;
      if (year !== undefined && itemYear === year) score += 40;
      else if (year !== undefined && itemYear !== null && Math.abs(itemYear - year) === 1) {
        score += 15;
      }
      if (item.poster_path) score += 5;

      const candidate: TmdbCandidateDto = {
        tmdbId: item.id,
        title: item.title || item.original_title || 'Untitled',
        originalTitle: item.original_title ?? null,
        releaseYear: itemYear,
        overview: item.overview?.trim() || null,
        posterUrl: buildImageUrl(item.poster_path, 'w342'),
        tmdbRating: roundRating(item.vote_average),
      };
      return { candidate, score };
    });

    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, 5).map((entry) => entry.candidate);
  }

  async getMovieDetails(tmdbId: number, counter?: { count: number }): Promise<TmdbMovieDetailDto> {
    const vi = await this.tmdbGet<TmdbMovieApiResponse>(
      `/movie/${tmdbId}`,
      {
        language: 'vi-VN',
        append_to_response: 'credits,external_ids,translations',
      },
      counter,
    );

    const translations = vi.translations?.translations ?? [];
    const enTrans =
      translations.find((tr) => tr.iso_639_1 === 'en' && tr.iso_3166_1 === 'US') ??
      translations.find((tr) => tr.iso_639_1 === 'en');

    const enTitle =
      enTrans?.data?.title?.trim() || vi.original_title?.trim() || vi.title?.trim() || 'Untitled';
    const viTitleRaw = vi.title?.trim() || null;
    const vietnameseTitle =
      viTitleRaw && viTitleRaw.toLowerCase() !== enTitle.toLowerCase() ? viTitleRaw : null;

    const overview = vi.overview?.trim() || enTrans?.data?.overview?.trim() || null;
    const genres = (vi.genres ?? []).map((g) => g.name.trim()).filter(Boolean);

    const director = vi.credits?.crew?.find((c) => c.job === 'Director')?.name?.trim() ?? null;
    const cast = (vi.credits?.cast ?? [])
      .slice()
      .sort((a, b) => (a.order ?? 999) - (b.order ?? 999))
      .slice(0, 5)
      .map((c) => c.name?.trim())
      .filter((n): n is string => Boolean(n));

    return {
      tmdbId: vi.id,
      imdbId: vi.external_ids?.imdb_id || vi.imdb_id || null,
      title: enTitle,
      originalTitle: vi.original_title?.trim() || null,
      vietnameseTitle,
      releaseYear: parseReleaseYear(vi.release_date),
      overview,
      genres,
      runtimeMinutes: vi.runtime ?? null,
      posterUrl: buildImageUrl(vi.poster_path, 'w500'),
      backdropUrl: buildImageUrl(vi.backdrop_path, 'w1280'),
      tmdbRating: roundRating(vi.vote_average),
      director,
      cast,
    };
  }

  async enrichMovie(movieId: string, tmdbId: number, overwrite = false): Promise<MovieItemDto> {
    const prisma = this.requirePrisma();
    const existing = await prisma.movie.findUnique({ where: { id: movieId } });
    if (!existing) {
      const lang = I18nContext.current()?.lang;
      const msg = this.i18n
        ? this.i18n.t('common.movieNotFound', { lang, args: { slug: movieId } })
        : `Movie "${movieId}" was not found.`;
      throw new NotFoundException(msg);
    }

    const details = await this.getMovieDetails(tmdbId);

    const nextTitle = overwrite ? details.title : existing.title;
    const nextOriginalTitle = overwrite
      ? details.originalTitle
      : existing.originalTitle || details.originalTitle;
    const nextVietnameseTitle = overwrite
      ? details.vietnameseTitle
      : existing.vietnameseTitle || details.vietnameseTitle;
    const nextReleaseYear = overwrite
      ? details.releaseYear
      : (existing.releaseYear ?? details.releaseYear);
    const nextOverview = overwrite ? details.overview : existing.overview || details.overview;
    const nextGenres = overwrite
      ? details.genres
      : existing.genres.length > 0
        ? existing.genres
        : details.genres;
    const nextRuntime = overwrite
      ? details.runtimeMinutes
      : (existing.runtimeMinutes ?? details.runtimeMinutes);
    const nextPosterUrl = overwrite ? details.posterUrl : existing.posterUrl || details.posterUrl;
    const nextBackdropUrl = overwrite
      ? details.backdropUrl
      : existing.backdropUrl || details.backdropUrl;
    const nextRating = overwrite ? details.tmdbRating : (existing.tmdbRating ?? details.tmdbRating);
    const nextImdbId = overwrite ? details.imdbId : existing.imdbId || details.imdbId;
    const nextDirector = overwrite ? details.director : existing.director || details.director;
    const nextCast = overwrite
      ? details.cast
      : existing.cast.length > 0
        ? existing.cast
        : details.cast;

    const searchable = [nextTitle, nextOriginalTitle, nextVietnameseTitle]
      .filter(Boolean)
      .join(' ');

    const updated = await prisma.movie.update({
      where: { id: movieId },
      data: {
        title: nextTitle,
        originalTitle: nextOriginalTitle,
        vietnameseTitle: nextVietnameseTitle,
        releaseYear: nextReleaseYear,
        overview: nextOverview,
        genres: nextGenres,
        runtimeMinutes: nextRuntime,
        tmdbId: details.tmdbId,
        imdbId: nextImdbId,
        posterUrl: nextPosterUrl,
        backdropUrl: nextBackdropUrl,
        tmdbRating: nextRating,
        director: nextDirector,
        cast: nextCast,
        enrichedAt: new Date(),
        normalizedSearchText: normalizeSearchText(searchable),
      },
      include: MOVIE_WITH_COPIES_INCLUDE,
    });

    return serializeMovie(updated);
  }

  async matchBatch(items: MatchBatchItemDto[]): Promise<TmdbBatchMatchResponseDto> {
    this.requireToken();
    const counter = { count: 0 };

    // Deduplicate identical titles+year inside the same batch so TMDB is only queried once per unique movie
    const uniqueGroups = new Map<string, { queryItem: MatchBatchItemDto; indices: number[] }>();

    items.forEach((item, index) => {
      const key = `${normalizeSearchText(item.title)}::${item.releaseYear ?? ''}`;
      const existingGroup = uniqueGroups.get(key);
      if (existingGroup) {
        existingGroup.indices.push(index);
      } else {
        uniqueGroups.set(key, { queryItem: item, indices: [index] });
      }
    });

    const groups = Array.from(uniqueGroups.values());
    const results: TmdbBatchMatchRowResultDto[] = new Array(items.length);
    const concurrency = 6;
    let cursor = 0;

    const worker = async () => {
      while (cursor < groups.length) {
        const groupIdx = cursor;
        cursor += 1;
        const group = groups[groupIdx];
        if (!group) continue;
        const { queryItem, indices } = group;

        let outcome: Omit<TmdbBatchMatchRowResultDto, 'rowNumber'>;
        try {
          let candidates = await this.searchMovies(
            queryItem.title,
            queryItem.releaseYear ?? undefined,
            counter,
          );
          if (candidates.length === 0 && queryItem.vietnameseTitle) {
            candidates = await this.searchMovies(
              queryItem.vietnameseTitle,
              queryItem.releaseYear ?? undefined,
              counter,
            );
          }

          const top = candidates[0];
          if (!top) {
            outcome = { status: 'not_found', selected: null, candidates: [] };
          } else {
            const normQuery = normalizeSearchText(queryItem.title);
            const topNorm = normalizeSearchText(top.title);
            const topOrigNorm = normalizeSearchText(top.originalTitle || '');
            const titleExact = topNorm === normQuery || topOrigNorm === normQuery;
            const yearExact =
              queryItem.releaseYear != null && top.releaseYear === queryItem.releaseYear;

            const isExact =
              (candidates.length === 1 && (titleExact || yearExact)) ||
              (titleExact && (yearExact || queryItem.releaseYear == null));

            if (isExact) {
              const selected = await this.getMovieDetails(top.tmdbId, counter);
              outcome = { status: 'exact', selected, candidates };
            } else {
              outcome = { status: 'ambiguous', selected: null, candidates };
            }
          }
        } catch {
          outcome = { status: 'not_found', selected: null, candidates: [] };
        }

        for (const idx of indices) {
          const originalItem = items[idx];
          if (originalItem) {
            results[idx] = {
              rowNumber: originalItem.rowNumber,
              ...outcome,
            };
          }
        }
      }
    };

    await Promise.all(Array.from({ length: Math.min(concurrency, groups.length) }, () => worker()));

    return {
      results,
      tmdbRequestsCount: counter.count,
    };
  }
}
