import type { MovieFacetsDto } from '@cine-vault/shared';
import {
  Injectable,
  NotFoundException,
  Optional,
  ServiceUnavailableException,
} from '@nestjs/common';
import { I18nContext, I18nService } from 'nestjs-i18n';
import { PrismaService } from '../../database/prisma.service';
import type { Prisma } from '../../generated/prisma/client';
import type { CreateCopyDto } from './dto/create-copy.dto';
import type { CreateMovieDto } from './dto/create-movie.dto';
import type { ListMoviesQueryDto } from './dto/list-movies-query.dto';
import type { MovieLookupQueryDto } from './dto/movie-lookup-query.dto';
import type { UpdateMovieDto } from './dto/update-movie.dto';
import { MOVIE_WITH_COPIES_INCLUDE, serializeMovie, serializeMovieCopy } from './movie.serializer';

// Static sample fixture for Lesson 02 only (not an in-memory database).
const SAMPLE_MOVIE = {
  slug: 'interstellar',
  title: 'Interstellar',
  releaseYear: 2014,
} as const;

export function normalizeSearchText(value: string): string {
  return value
    .toLowerCase()
    .replace(/đ/g, 'd')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

@Injectable()
export class MoviesService {
  constructor(
    private readonly i18n: I18nService,
    @Optional() private readonly prisma?: PrismaService,
  ) {}

  private requirePrisma(): PrismaService {
    if (!this.prisma) {
      throw new ServiceUnavailableException('PrismaService is not available.');
    }
    this.prisma.ensureConfigured();
    return this.prisma;
  }

  validatePayload(dto: CreateMovieDto) {
    const lang = I18nContext.current()?.lang;
    const data: { title: string; releaseYear?: number; catalogNumber?: string } = {
      title: dto.title,
    };
    if (dto.releaseYear !== undefined) {
      data.releaseYear = dto.releaseYear;
    }
    if (dto.catalogNumber !== undefined) {
      data.catalogNumber = dto.catalogNumber;
    }

    return {
      valid: true,
      message: this.i18n.t('common.movieValidated', { lang }),
      data,
    };
  }

  getPreviewBySlug(slug: string, query: MovieLookupQueryDto) {
    if (slug !== SAMPLE_MOVIE.slug) {
      const lang = I18nContext.current()?.lang;
      throw new NotFoundException(this.i18n.t('common.movieNotFound', { lang, args: { slug } }));
    }

    return {
      ...SAMPLE_MOVIE,
      ...(query.year !== undefined ? { requestedYear: query.year } : {}),
    };
  }

  buildWhereInput(query: ListMoviesQueryDto = {}): Prisma.MovieWhereInput {
    const conditions: Prisma.MovieWhereInput[] = [];

    if (query.search) {
      const normalized = normalizeSearchText(query.search);
      if (normalized) {
        conditions.push({
          OR: [
            { normalizedSearchText: { contains: normalized, mode: 'insensitive' } },
            {
              copies: {
                some: {
                  OR: [
                    { homeCode: { contains: query.search, mode: 'insensitive' } },
                    { catalogNumber: { contains: query.search, mode: 'insensitive' } },
                    { rawTitle: { contains: query.search, mode: 'insensitive' } },
                  ],
                },
              },
            },
          ],
        });
      }
    }

    const effectiveFormat = query.format || query.quality;
    if (effectiveFormat && effectiveFormat.toLowerCase() !== 'all') {
      conditions.push({
        copies: {
          some: {
            format: { equals: effectiveFormat, mode: 'insensitive' },
          },
        },
      });
    }

    if (query.year !== undefined) {
      conditions.push({ releaseYear: query.year });
    }

    if (query.genre && query.genre.toLowerCase() !== 'all') {
      conditions.push({ genres: { has: query.genre } });
    }

    if (query.unenriched === 'true') {
      conditions.push({
        tmdbId: null,
        posterUrl: null,
      });
    }

    return conditions.length > 0 ? { AND: conditions } : {};
  }

  async getFacets(): Promise<MovieFacetsDto> {
    const prisma = this.requirePrisma();
    const [formatGroups, yearRows, genreRows] = await Promise.all([
      prisma.movieCopy.groupBy({
        by: ['format'],
        where: { format: { not: null } },
        _count: { _all: true },
      }),
      prisma.movie.findMany({
        where: { releaseYear: { not: null } },
        select: { releaseYear: true },
        distinct: ['releaseYear'],
        orderBy: { releaseYear: 'desc' },
      }),
      prisma.movie.findMany({
        select: { genres: true },
      }),
    ]);

    const formats = formatGroups
      .filter((row): row is { format: string; _count: { _all: number } } => Boolean(row.format))
      .map((row) => ({ value: row.format, count: row._count._all }))
      .sort((a, b) => b.count - a.count || a.value.localeCompare(b.value));

    const years = yearRows
      .map((r) => r.releaseYear)
      .filter((y): y is number => typeof y === 'number')
      .sort((a, b) => b - a);

    const genreSet = new Set<string>();
    for (const row of genreRows) {
      for (const g of row.genres) {
        if (g.trim()) genreSet.add(g.trim());
      }
    }

    return {
      formats,
      years,
      genres: Array.from(genreSet).sort((a, b) => a.localeCompare(b)),
    };
  }

  async listMovies(query: ListMoviesQueryDto = {}) {
    const prisma = this.requirePrisma();
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;
    const where = this.buildWhereInput(query);

    const [items, total] = await Promise.all([
      prisma.movie.findMany({
        where,
        include: MOVIE_WITH_COPIES_INCLUDE,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.movie.count({ where }),
    ]);

    return { items: items.map(serializeMovie), page, limit, total };
  }

  async getRandomMovie(format?: string) {
    const prisma = this.requirePrisma();
    const where = this.buildWhereInput({ format });
    const total = await prisma.movie.count({ where });
    if (total === 0) {
      return { movie: null };
    }

    const skip = Math.floor(Math.random() * total);
    const items = await prisma.movie.findMany({
      where,
      include: MOVIE_WITH_COPIES_INCLUDE,
      orderBy: { createdAt: 'desc' },
      skip,
      take: 1,
    });

    return { movie: items[0] ? serializeMovie(items[0]) : null };
  }

  async getMovieById(id: string) {
    const prisma = this.requirePrisma();
    const movie = await prisma.movie.findUnique({
      where: { id },
      include: MOVIE_WITH_COPIES_INCLUDE,
    });

    if (!movie) {
      const lang = I18nContext.current()?.lang;
      throw new NotFoundException(
        this.i18n.t('common.movieNotFound', { lang, args: { slug: id } }),
      );
    }

    return serializeMovie(movie);
  }

  async createMovie(createdByUserId: string, dto: CreateMovieDto) {
    const prisma = this.requirePrisma();
    const effectiveFormat = dto.format || dto.quality || null;
    const hasCopyDetails = Boolean(
      dto.homeCode ||
      dto.catalogNumber ||
      effectiveFormat ||
      dto.audioSpec ||
      dto.edition ||
      dto.rawTitle ||
      dto.notes ||
      dto.purchaseBatchId ||
      dto.price !== undefined ||
      dto.fileSizeMb !== undefined,
    );
    const searchable = [dto.title, dto.originalTitle, dto.vietnameseTitle]
      .filter(Boolean)
      .join(' ');

    const created = await prisma.movie.create({
      data: {
        ownerId: createdByUserId,
        title: dto.title,
        originalTitle: dto.originalTitle || null,
        vietnameseTitle: dto.vietnameseTitle || null,
        releaseYear: dto.releaseYear ?? null,
        overview: dto.overview || null,
        genres: dto.genres?.map((g) => g.trim()).filter(Boolean) ?? [],
        runtimeMinutes: dto.runtimeMinutes ?? null,
        normalizedSearchText: normalizeSearchText(searchable),
        ...(hasCopyDetails
          ? {
              copies: {
                create: {
                  ownerId: createdByUserId,
                  homeCode: dto.homeCode || null,
                  catalogNumber: dto.catalogNumber || null,
                  format: effectiveFormat,
                  audioSpec: dto.audioSpec || null,
                  edition: dto.edition || null,
                  rawTitle: dto.rawTitle || null,
                  purchaseBatchId: dto.purchaseBatchId || null,
                  price: dto.price ?? null,
                  fileSizeMb: dto.fileSizeMb ?? null,
                  notes: dto.notes || null,
                },
              },
            }
          : {}),
      },
      include: MOVIE_WITH_COPIES_INCLUDE,
    });

    return serializeMovie(created);
  }

  async updateMovie(id: string, dto: UpdateMovieDto) {
    const prisma = this.requirePrisma();
    const existing = await prisma.movie.findUnique({
      where: { id },
    });

    if (!existing) {
      const lang = I18nContext.current()?.lang;
      throw new NotFoundException(
        this.i18n.t('common.movieNotFound', { lang, args: { slug: id } }),
      );
    }

    const nextTitle = dto.title ?? existing.title;
    const nextOriginalTitle =
      dto.originalTitle !== undefined ? dto.originalTitle || null : existing.originalTitle;
    const nextVietnameseTitle =
      dto.vietnameseTitle !== undefined ? dto.vietnameseTitle || null : existing.vietnameseTitle;
    const nextReleaseYear = dto.releaseYear !== undefined ? dto.releaseYear : existing.releaseYear;
    const nextOverview = dto.overview !== undefined ? dto.overview || null : existing.overview;
    const nextGenres =
      dto.genres !== undefined ? dto.genres.map((g) => g.trim()).filter(Boolean) : existing.genres;
    const nextRuntimeMinutes =
      dto.runtimeMinutes !== undefined ? dto.runtimeMinutes : existing.runtimeMinutes;
    const searchable = [nextTitle, nextOriginalTitle, nextVietnameseTitle]
      .filter(Boolean)
      .join(' ');

    const updated = await prisma.movie.update({
      where: { id },
      data: {
        title: nextTitle,
        originalTitle: nextOriginalTitle,
        vietnameseTitle: nextVietnameseTitle,
        releaseYear: nextReleaseYear,
        overview: nextOverview,
        genres: nextGenres,
        runtimeMinutes: nextRuntimeMinutes,
        normalizedSearchText: normalizeSearchText(searchable),
      },
      include: MOVIE_WITH_COPIES_INCLUDE,
    });

    return serializeMovie(updated);
  }

  async addCopy(movieId: string, createdByUserId: string, dto: CreateCopyDto) {
    const prisma = this.requirePrisma();
    const movie = await prisma.movie.findUnique({
      where: { id: movieId },
      select: { id: true },
    });

    if (!movie) {
      const lang = I18nContext.current()?.lang;
      throw new NotFoundException(
        this.i18n.t('common.movieNotFound', { lang, args: { slug: movieId } }),
      );
    }

    const effectiveFormat = dto.format || dto.quality || null;

    const created = await prisma.movieCopy.create({
      data: {
        ownerId: createdByUserId,
        movieId,
        homeCode: dto.homeCode || null,
        catalogNumber: dto.catalogNumber || null,
        format: effectiveFormat,
        audioSpec: dto.audioSpec || null,
        edition: dto.edition || null,
        rawTitle: dto.rawTitle || null,
        purchaseBatchId: dto.purchaseBatchId || null,
        price: dto.price ?? null,
        fileSizeMb: dto.fileSizeMb ?? null,
        notes: dto.notes || null,
      },
      include: {
        purchaseBatch: { select: { title: true } },
      },
    });

    return serializeMovieCopy(created);
  }

  async deleteCopy(copyId: string) {
    const prisma = this.requirePrisma();
    const existing = await prisma.movieCopy.findUnique({
      where: { id: copyId },
      select: { id: true },
    });

    if (!existing) {
      const lang = I18nContext.current()?.lang;
      throw new NotFoundException(
        this.i18n.t('common.copyNotFound', { lang, args: { id: copyId } }),
      );
    }

    await prisma.movieCopy.delete({ where: { id: copyId } });
    return { deleted: true, id: copyId };
  }

  async deleteMovie(id: string) {
    const prisma = this.requirePrisma();
    const existing = await prisma.movie.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!existing) {
      const lang = I18nContext.current()?.lang;
      throw new NotFoundException(
        this.i18n.t('common.movieNotFound', { lang, args: { slug: id } }),
      );
    }

    await prisma.movie.delete({ where: { id } });
    return { deleted: true, id };
  }
}
