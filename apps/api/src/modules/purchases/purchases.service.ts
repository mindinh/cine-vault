import type { PurchaseBatchDetailDto, PurchaseBatchSummaryDto } from '@cine-vault/shared';
import { Injectable, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { I18nContext, I18nService } from 'nestjs-i18n';
import { PrismaService } from '../../database/prisma.service';
import type { CreatePurchaseBatchDto } from './dto/create-purchase-batch.dto';

@Injectable()
export class PurchasesService {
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

  async list(): Promise<PurchaseBatchSummaryDto[]> {
    const prisma = this.requirePrisma();
    const batches = await prisma.purchaseBatch.findMany({
      include: {
        _count: { select: { copies: true } },
      },
      orderBy: { purchasedAt: 'desc' },
    });

    return batches.map((b) => ({
      id: b.id,
      title: b.title,
      vendor: b.vendor,
      purchasedAt: b.purchasedAt.toISOString(),
      totalPrice: b.totalPrice,
      notes: b.notes,
      copyCount: b._count.copies,
      createdAt: b.createdAt.toISOString(),
    }));
  }

  async getById(id: string): Promise<PurchaseBatchDetailDto> {
    const prisma = this.requirePrisma();
    const batch = await prisma.purchaseBatch.findUnique({
      where: { id },
      include: {
        copies: {
          include: {
            movie: { select: { id: true, title: true, releaseYear: true } },
          },
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!batch) {
      const lang = I18nContext.current()?.lang;
      throw new NotFoundException(this.i18n.t('common.purchaseNotFound', { lang, args: { id } }));
    }

    return {
      id: batch.id,
      title: batch.title,
      vendor: batch.vendor,
      purchasedAt: batch.purchasedAt.toISOString(),
      totalPrice: batch.totalPrice,
      notes: batch.notes,
      copyCount: batch.copies.length,
      createdAt: batch.createdAt.toISOString(),
      copies: batch.copies.map((copy) => ({
        id: copy.id,
        movieId: copy.movie.id,
        movieTitle: copy.movie.title,
        releaseYear: copy.movie.releaseYear,
        homeCode: copy.homeCode,
        catalogNumber: copy.catalogNumber,
        format: copy.format,
        audioSpec: copy.audioSpec,
        edition: copy.edition,
        price: copy.price,
        fileSizeMb: copy.fileSizeMb,
      })),
    };
  }

  async create(ownerId: string, dto: CreatePurchaseBatchDto): Promise<PurchaseBatchSummaryDto> {
    const prisma = this.requirePrisma();
    const created = await prisma.purchaseBatch.create({
      data: {
        ownerId,
        title: dto.title,
        vendor: dto.vendor || null,
        purchasedAt: dto.purchasedAt ? new Date(dto.purchasedAt) : new Date(),
        totalPrice: dto.totalPrice ?? null,
        notes: dto.notes || null,
      },
    });

    return {
      id: created.id,
      title: created.title,
      vendor: created.vendor,
      purchasedAt: created.purchasedAt.toISOString(),
      totalPrice: created.totalPrice,
      notes: created.notes,
      copyCount: 0,
      createdAt: created.createdAt.toISOString(),
    };
  }

  async delete(id: string) {
    const prisma = this.requirePrisma();
    const existing = await prisma.purchaseBatch.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!existing) {
      const lang = I18nContext.current()?.lang;
      throw new NotFoundException(this.i18n.t('common.purchaseNotFound', { lang, args: { id } }));
    }

    await prisma.purchaseBatch.delete({ where: { id } });
    return { deleted: true, id };
  }
}
