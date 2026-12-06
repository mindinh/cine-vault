import type { DashboardSummaryDto } from '@cine-vault/shared';
import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { MOVIE_WITH_COPIES_INCLUDE, serializeMovie } from '../movies/movie.serializer';

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  private requirePrisma(): PrismaService {
    if (!this.prisma) {
      throw new ServiceUnavailableException('PrismaService is not available.');
    }
    this.prisma.ensureConfigured();
    return this.prisma;
  }

  async getSummary(): Promise<DashboardSummaryDto> {
    const prisma = this.requirePrisma();

    const [
      totalMovies,
      totalCopies,
      totalBatches,
      enrichedMoviesCount,
      watchlistCount,
      collectionsCount,
      copyAgg,
      batchAgg,
      formatRows,
      recentMoviesRaw,
      recentPurchasesRaw,
    ] = await Promise.all([
      prisma.movie.count(),
      prisma.movieCopy.count(),
      prisma.purchaseBatch.count(),
      prisma.movie.count({
        where: {
          OR: [{ tmdbId: { not: null } }, { posterUrl: { not: null } }],
        },
      }),
      prisma.watchlistItem.count(),
      prisma.collection.count(),
      prisma.movieCopy.aggregate({
        _sum: { price: true },
      }),
      prisma.purchaseBatch.aggregate({
        _sum: { totalPrice: true },
      }),
      prisma.movieCopy.groupBy({
        by: ['format'],
        _count: { _all: true },
      }),
      prisma.movie.findMany({
        take: 6,
        orderBy: { createdAt: 'desc' },
        include: MOVIE_WITH_COPIES_INCLUDE,
      }),
      prisma.purchaseBatch.findMany({
        take: 5,
        orderBy: { purchasedAt: 'desc' },
        include: {
          _count: { select: { copies: true } },
        },
      }),
    ]);

    const batchSpend = batchAgg._sum.totalPrice ?? 0;
    const copySpend = copyAgg._sum.price ?? 0;
    const totalSpendVnd = Math.max(batchSpend, copySpend);
    const distinctFormatsCount = formatRows.filter((row) => Boolean(row.format)).length;

    return {
      totalMovies,
      totalCopies,
      totalBatches,
      totalSpendVnd,
      enrichedMoviesCount,
      distinctFormatsCount,
      watchlistCount,
      collectionsCount,
      formatBreakdown: formatRows
        .map((row) => ({
          format: row.format || 'Unspecified',
          count: row._count._all,
        }))
        .sort((a, b) => b.count - a.count),
      recentMovies: recentMoviesRaw.map(serializeMovie),
      recentPurchases: recentPurchasesRaw.map((b) => ({
        id: b.id,
        title: b.title,
        vendor: b.vendor,
        purchasedAt: b.purchasedAt.toISOString(),
        totalPrice: b.totalPrice,
        notes: b.notes,
        copyCount: b._count.copies,
        createdAt: b.createdAt.toISOString(),
      })),
    };
  }
}
