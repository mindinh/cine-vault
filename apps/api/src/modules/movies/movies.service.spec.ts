import { NotFoundException } from '@nestjs/common';
import type { I18nService } from 'nestjs-i18n';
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
});
