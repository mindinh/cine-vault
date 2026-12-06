import { ServiceUnavailableException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import type { PrismaService } from '../../../database/prisma.service';
import { TmdbService } from './tmdb.service';

describe('TmdbService', () => {
  const originalFetch = global.fetch;
  const originalToken = process.env.TMDB_API_TOKEN;
  const originalKey = process.env.TMDB_API_KEY;

  afterEach(() => {
    global.fetch = originalFetch;
    process.env.TMDB_API_TOKEN = originalToken;
    process.env.TMDB_API_KEY = originalKey;
    jest.restoreAllMocks();
  });

  it('reports configured=false and throws 503 when token is missing', async () => {
    delete process.env.TMDB_API_TOKEN;
    delete process.env.TMDB_API_KEY;
    const configMock = { get: () => undefined } as unknown as ConfigService;
    const svc = new TmdbService(configMock);

    expect(svc.isConfigured()).toBe(false);
    await expect(svc.searchMovies('Interstellar')).rejects.toThrow(ServiceUnavailableException);
  });

  it('auto-detects JWT Bearer token vs v3 api_key when calling TMDB', async () => {
    const fetchMock = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ results: [] }),
    });
    global.fetch = fetchMock as unknown as typeof fetch;

    const bearerSvc = new TmdbService({
      get: (k: string) => (k === 'TMDB_API_TOKEN' ? 'eyJ.payload.sig' : undefined),
    } as unknown as ConfigService);
    await bearerSvc.searchMovies('Dune', 2021);
    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBe('Bearer eyJ.payload.sig');

    fetchMock.mockClear();
    const v3Svc = new TmdbService({
      get: (k: string) => (k === 'TMDB_API_TOKEN' ? 'abc123v3key' : undefined),
    } as unknown as ConfigService);
    await v3Svc.searchMovies('Dune', 2021);
    expect(String(fetchMock.mock.calls[0][0])).toContain('api_key=abc123v3key');
  });

  it('merges vi-VN and en-US metadata and respects overwrite=false in enrichMovie', async () => {
    const fetchMock = jest.fn(async (url: string) => {
      if (url.includes('language=vi-VN')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            id: 157336,
            title: 'Hố Đen Tử Thần',
            original_title: 'Interstellar',
            release_date: '2014-11-05',
            overview: 'Mô tả tiếng Việt',
            genres: [{ id: 18, name: 'Chính Kịch' }],
            runtime: 169,
            poster_path: '/poster.jpg',
            backdrop_path: '/backdrop.jpg',
            vote_average: 8.43,
            external_ids: { imdb_id: 'tt0816692' },
            credits: {
              crew: [{ job: 'Director', name: 'Christopher Nolan' }],
              cast: [{ name: 'Matthew McConaughey', order: 0 }],
            },
          }),
        };
      }
      return {
        ok: true,
        status: 200,
        json: async () => ({
          id: 157336,
          title: 'Interstellar',
          original_title: 'Interstellar',
          release_date: '2014-11-05',
          overview: 'English overview',
        }),
      };
    });
    global.fetch = fetchMock as unknown as typeof fetch;

    const findUnique = jest.fn().mockResolvedValue({
      id: 'm1',
      title: 'Interstellar (Custom)',
      originalTitle: null,
      vietnameseTitle: 'Tên Riêng Của Tôi',
      releaseYear: 2014,
      overview: null,
      genres: [],
      runtimeMinutes: null,
      posterUrl: null,
      backdropUrl: null,
      tmdbRating: null,
      imdbId: null,
      director: null,
      cast: [],
    });
    const update = jest.fn().mockImplementation(async ({ data }) => ({
      id: 'm1',
      ...data,
      createdAt: new Date('2026-01-01T00:00:00Z'),
      updatedAt: new Date('2026-01-01T00:00:00Z'),
      copies: [],
    }));

    const prismaMock = {
      isConfigured: true,
      ensureConfigured: jest.fn(),
      movie: { findUnique, update },
    } as unknown as PrismaService;

    const svc = new TmdbService(
      { get: () => 'eyJ.payload.sig' } as unknown as ConfigService,
      prismaMock,
    );

    const updated = await svc.enrichMovie('m1', 157336, false);
    // Existing curated fields stay untouched when overwrite=false
    expect(updated.title).toBe('Interstellar (Custom)');
    expect(updated.vietnameseTitle).toBe('Tên Riêng Của Tôi');
    // Missing fields are filled from TMDB
    expect(updated.overview).toBe('Mô tả tiếng Việt');
    expect(updated.posterUrl).toBe('https://image.tmdb.org/t/p/w500/poster.jpg');
    expect(updated.director).toBe('Christopher Nolan');
    expect(updated.tmdbId).toBe(157336);
  });
});
