import { Injectable, NotFoundException } from '@nestjs/common';
import { I18nContext, I18nService } from 'nestjs-i18n';
import type { CreateMovieDto } from './dto/create-movie.dto';
import type { MovieLookupQueryDto } from './dto/movie-lookup-query.dto';

// Static sample fixture for Lesson 02 only (not an in-memory database).
const SAMPLE_MOVIE = {
  slug: 'interstellar',
  title: 'Interstellar',
  releaseYear: 2014,
} as const;

@Injectable()
export class MoviesService {
  constructor(private readonly i18n: I18nService) {}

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
}
