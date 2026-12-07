import { NotFoundException } from '@nestjs/common';
import type { I18nService } from 'nestjs-i18n';
import type { PrismaService } from '../../database/prisma.service';
import { MOVIE_WITH_COPIES_INCLUDE } from './movie.serializer';
import { MoviesService } from './movies.service';

describe('MoviesService', () => {
  const tMock = jest.fn((key: string, options?: { args?: Record<string, unknown> }) => {
    if (key === 'common.movieValidated') return 'Movie payload is valid.';
    if (key === 'common.movieNotFound') {
      return `Movie "${String(options?.args?.slug ?? '')}" was not found.`;
    }
    return key;
  });

  const i18nMock = { t: tMock } as unknown as I18nService;
  let service: MoviesService;

  beforeEach(() => {
    tMock.mockClear();
    service = new MoviesService(i18nMock);
  });

  it('returns validated payload including optional releaseYear and catalogNumber', () => {
    const result = service.validatePayload({
      title: 'Dune',
      releaseYear: 2021,
      catalogNumber: '0012',
    });

    expect(result).toEqual({
      valid: true,
      message: 'Movie payload is valid.',
      data: {
        title: 'Dune',
        releaseYear: 2021,
        catalogNumber: '0012',
      },
    });
    expect(tMock).toHaveBeenCalledWith('common.movieValidated', { lang: undefined });
  });

  it('omits undefined optional fields from validated data', () => {
    const result = service.validatePayload({ title: 'Arrival' });

    expect(result.data).toEqual({ title: 'Arrival' });
    expect('releaseYear' in result.data).toBe(false);
    expect('catalogNumber' in result.data).toBe(false);
  });

  it('returns sample movie preview for known slug and throws NotFoundException for unknown slug', () => {
    expect(service.getPreviewBySlug('interstellar', { year: 2014 })).toEqual({
      slug: 'interstellar',
      title: 'Interstellar',
      releaseYear: 2014,
      requestedYear: 2014,
    });

    expect(() => service.getPreviewBySlug('unknown', {})).toThrow(NotFoundException);
    expect(tMock).toHaveBeenCalledWith('common.movieNotFound', {
      lang: undefined,
      args: { slug: 'unknown' },
    });
  });

  it('lists shared catalog movies with accent-stripped search, dynamic format, year, genre, unenriched filters, and pagination', async () => {
    const findMany = jest.fn().mockResolvedValue([
      {
        id: 'm1',
        title: 'Mắt biếc',
        originalTitle: null,
        vietnameseTitle: null,
        releaseYear: 2019,
        overview: null,
        genres: ['Romance'],
        runtimeMinutes: null,
        posterKey: null,
        tmdbId: null,
        imdbId: null,
        posterUrl: null,
        backdropUrl: null,
        tmdbRating: null,
        director: null,
        cast: [],
        enrichedAt: null,
        createdAt: new Date('2026-01-01T00:00:00Z'),
        updatedAt: new Date('2026-01-01T00:00:00Z'),
        copies: [],
      },
    ]);
    const count = jest.fn().mockResolvedValue(1);
    const prismaMock = {
      isConfigured: true,
      ensureConfigured: jest.fn(),
      movie: { findMany, count },
    } as unknown as PrismaService;

    const dbService = new MoviesService(i18nMock, prismaMock);
    const result = await dbService.listMovies({
      search: 'Mắt Biếc',
      format: '2D 25G',
      year: 2019,
      genre: 'Romance',
      unenriched: 'true',
      page: 2,
      limit: 10,
    });

    expect(result.total).toBe(1);
    expect(result.page).toBe(2);
    expect(result.limit).toBe(10);
    expect(result.items[0]?.title).toBe('Mắt biếc');
    expect(findMany).toHaveBeenCalledWith({
      where: {
        AND: [
          {
            OR: [
              { normalizedSearchText: { contains: 'mat biec', mode: 'insensitive' } },
              {
                copies: {
                  some: {
                    OR: [
                      { homeCode: { contains: 'Mắt Biếc', mode: 'insensitive' } },
                      { catalogNumber: { contains: 'Mắt Biếc', mode: 'insensitive' } },
                      { rawTitle: { contains: 'Mắt Biếc', mode: 'insensitive' } },
                    ],
                  },
                },
              },
            ],
          },
          { copies: { some: { format: { equals: '2D 25G', mode: 'insensitive' } } } },
          { releaseYear: 2019 },
          { genres: { has: 'Romance' } },
          { tmdbId: null, posterUrl: null },
        ],
      },
      include: MOVIE_WITH_COPIES_INCLUDE,
      orderBy: { createdAt: 'desc' },
      skip: 10,
      take: 10,
    });
  });

  it('computes dynamic facets from DB records', async () => {
    const groupBy = jest.fn().mockResolvedValue([
      { format: '2D 25G', _count: { _all: 5 } },
      { format: '4K 66G', _count: { _all: 12 } },
    ]);
    const findMany = jest
      .fn()
      .mockResolvedValueOnce([{ releaseYear: 2026 }, { releaseYear: 2019 }])
      .mockResolvedValueOnce([{ genres: ['Drama', 'Sci-Fi'] }, { genres: ['Drama', 'Action'] }]);

    const prismaMock = {
      isConfigured: true,
      ensureConfigured: jest.fn(),
      movieCopy: { groupBy },
      movie: { findMany },
    } as unknown as PrismaService;

    const dbService = new MoviesService(i18nMock, prismaMock);
    const facets = await dbService.getFacets();

    expect(facets).toEqual({
      formats: [
        { value: '4K 66G', count: 12 },
        { value: '2D 25G', count: 5 },
      ],
      years: [2026, 2019],
      genres: ['Action', 'Drama', 'Sci-Fi'],
    });
  });

  it('preserves omitted fields and recomputes normalizedSearchText in updateMovie', async () => {
    const findUnique = jest.fn().mockResolvedValue({
      id: 'm1',
      title: 'Interstellar',
      originalTitle: null,
      vietnameseTitle: 'Hố đen tử thần',
      releaseYear: 2014,
      overview: null,
      genres: [],
      runtimeMinutes: null,
    });
    const update = jest.fn().mockResolvedValue({
      id: 'm1',
      title: 'Interstellar (IMAX)',
      originalTitle: null,
      vietnameseTitle: 'Hố đen tử thần',
      releaseYear: 2014,
      overview: null,
      genres: [],
      runtimeMinutes: null,
      posterKey: null,
      tmdbId: null,
      imdbId: null,
      posterUrl: null,
      backdropUrl: null,
      tmdbRating: null,
      director: null,
      cast: [],
      enrichedAt: null,
      createdAt: new Date('2026-01-01T00:00:00Z'),
      updatedAt: new Date('2026-01-01T00:00:00Z'),
      copies: [],
    });
    const prismaMock = {
      isConfigured: true,
      ensureConfigured: jest.fn(),
      movie: { findUnique, update },
    } as unknown as PrismaService;

    const dbService = new MoviesService(i18nMock, prismaMock);
    await dbService.updateMovie('m1', { title: 'Interstellar (IMAX)' });

    expect(update).toHaveBeenCalledWith({
      where: { id: 'm1' },
      data: {
        title: 'Interstellar (IMAX)',
        originalTitle: null,
        vietnameseTitle: 'Hố đen tử thần',
        releaseYear: 2014,
        overview: null,
        genres: [],
        runtimeMinutes: null,
        normalizedSearchText: 'interstellar (imax) ho den tu than',
      },
      include: MOVIE_WITH_COPIES_INCLUDE,
    });

    findUnique.mockResolvedValueOnce(null);
    await expect(dbService.updateMovie('missing', { title: 'Dune' })).rejects.toThrow(
      NotFoundException,
    );
  });

  it('returns random movie or null when catalog is empty', async () => {
    const count = jest.fn().mockResolvedValue(0);
    const findMany = jest.fn();
    const prismaMock = {
      isConfigured: true,
      ensureConfigured: jest.fn(),
      movie: { findMany, count },
    } as unknown as PrismaService;

    const dbService = new MoviesService(i18nMock, prismaMock);
    expect(await dbService.getRandomMovie()).toEqual({ movie: null });
    expect(findMany).not.toHaveBeenCalled();
  });
});
