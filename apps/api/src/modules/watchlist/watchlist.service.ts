import type { WatchlistItemDto } from '@cine-vault/shared';
import { Injectable, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { I18nContext, I18nService } from 'nestjs-i18n';
import { PrismaService } from '../../database/prisma.service';
import { MOVIE_WITH_COPIES_INCLUDE, serializeMovie } from '../movies/movie.serializer';
import type { AddWatchlistItemDto } from './dto/add-watchlist-item.dto';

@Injectable()
export class WatchlistService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly i18n: I18nService,
  ) {}

  private requirePrisma(): PrismaService {
    if (!this.prisma) {
      throw new ServiceUnavailableException('PrismaService is not available.');
    }
    this.prisma.ensureConfigured();
    return this.prisma;
  }

  async list(): Promise<WatchlistItemDto[]> {
    const prisma = this.requirePrisma();
    const rows = await prisma.watchlistItem.findMany({
      include: {
        movie: {
          include: MOVIE_WITH_COPIES_INCLUDE,
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return rows.map((row) => ({
      id: row.id,
      movieId: row.movieId,
      priority: row.priority,
      notes: row.notes,
      createdAt: row.createdAt.toISOString(),
      movie: serializeMovie(row.movie),
    }));
  }

  async add(ownerId: string, dto: AddWatchlistItemDto): Promise<WatchlistItemDto> {
    const prisma = this.requirePrisma();
    const movie = await prisma.movie.findUnique({
      where: { id: dto.movieId },
      select: { id: true },
    });

    if (!movie) {
      const lang = I18nContext.current()?.lang;
      throw new NotFoundException(
        this.i18n.t('common.movieNotFound', { lang, args: { slug: dto.movieId } }),
      );
    }

    const row = await prisma.watchlistItem.upsert({
      where: { movieId: dto.movieId },
      create: {
        ownerId,
        movieId: dto.movieId,
        priority: dto.priority || 'medium',
        notes: dto.notes || null,
      },
      update: {
        priority: dto.priority || 'medium',
        ...(dto.notes !== undefined ? { notes: dto.notes || null } : {}),
      },
      include: {
        movie: {
          include: MOVIE_WITH_COPIES_INCLUDE,
        },
      },
    });

    return {
      id: row.id,
      movieId: row.movieId,
      priority: row.priority,
      notes: row.notes,
      createdAt: row.createdAt.toISOString(),
      movie: serializeMovie(row.movie),
    };
  }

  async remove(id: string) {
    const prisma = this.requirePrisma();
    const existing = await prisma.watchlistItem.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!existing) {
      const lang = I18nContext.current()?.lang;
      throw new NotFoundException(this.i18n.t('common.watchlistNotFound', { lang, args: { id } }));
    }

    await prisma.watchlistItem.delete({ where: { id } });
    return { deleted: true, id };
  }
}
