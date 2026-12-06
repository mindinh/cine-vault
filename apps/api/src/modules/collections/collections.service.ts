import type { CollectionDto } from '@cine-vault/shared';
import {
  ConflictException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { I18nContext, I18nService } from 'nestjs-i18n';
import { PrismaService } from '../../database/prisma.service';
import { MOVIE_WITH_COPIES_INCLUDE, serializeMovie } from '../movies/movie.serializer';
import type { CreateCollectionDto } from './dto/create-collection.dto';

@Injectable()
export class CollectionsService {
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

  async list(): Promise<CollectionDto[]> {
    const prisma = this.requirePrisma();
    const collections = await prisma.collection.findMany({
      include: {
        items: {
          include: {
            movie: {
              include: MOVIE_WITH_COPIES_INCLUDE,
            },
          },
          orderBy: { createdAt: 'desc' },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return collections.map((col) => ({
      id: col.id,
      name: col.name,
      description: col.description,
      movieCount: col.items.length,
      movies: col.items.map((item) => serializeMovie(item.movie)),
      createdAt: col.createdAt.toISOString(),
    }));
  }

  async create(ownerId: string, dto: CreateCollectionDto): Promise<CollectionDto> {
    const prisma = this.requirePrisma();
    const existing = await prisma.collection.findFirst({
      where: { name: { equals: dto.name, mode: 'insensitive' } },
      select: { id: true },
    });

    if (existing) {
      const lang = I18nContext.current()?.lang;
      throw new ConflictException(
        this.i18n.t('common.collectionDuplicate', { lang, args: { name: dto.name } }),
      );
    }

    const created = await prisma.collection.create({
      data: {
        ownerId,
        name: dto.name,
        description: dto.description || null,
      },
    });

    return {
      id: created.id,
      name: created.name,
      description: created.description,
      movieCount: 0,
      movies: [],
      createdAt: created.createdAt.toISOString(),
    };
  }

  async addMovie(collectionId: string, movieId: string) {
    const prisma = this.requirePrisma();
    const [collection, movie] = await Promise.all([
      prisma.collection.findUnique({ where: { id: collectionId }, select: { id: true } }),
      prisma.movie.findUnique({ where: { id: movieId }, select: { id: true } }),
    ]);

    const lang = I18nContext.current()?.lang;
    if (!collection) {
      throw new NotFoundException(
        this.i18n.t('common.collectionNotFound', { lang, args: { id: collectionId } }),
      );
    }
    if (!movie) {
      throw new NotFoundException(
        this.i18n.t('common.movieNotFound', { lang, args: { slug: movieId } }),
      );
    }

    await prisma.collectionItem.upsert({
      where: {
        collectionId_movieId: { collectionId, movieId },
      },
      create: { collectionId, movieId },
      update: {},
    });

    return { added: true, collectionId, movieId };
  }

  async removeMovie(collectionId: string, movieId: string) {
    const prisma = this.requirePrisma();
    await prisma.collectionItem.deleteMany({
      where: { collectionId, movieId },
    });
    return { deleted: true, collectionId, movieId };
  }

  async delete(id: string) {
    const prisma = this.requirePrisma();
    const existing = await prisma.collection.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!existing) {
      const lang = I18nContext.current()?.lang;
      throw new NotFoundException(this.i18n.t('common.collectionNotFound', { lang, args: { id } }));
    }

    await prisma.collection.delete({ where: { id } });
    return { deleted: true, id };
  }
}
