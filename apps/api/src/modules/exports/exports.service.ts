import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import ExcelJS from 'exceljs';
import { PrismaService } from '../../database/prisma.service';
import type { ListMoviesQueryDto } from '../movies/dto/list-movies-query.dto';
import { MoviesService } from '../movies/movies.service';

@Injectable()
export class ExportsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly moviesService: MoviesService,
  ) {}

  private requirePrisma(): PrismaService {
    if (!this.prisma) {
      throw new ServiceUnavailableException('PrismaService is not available.');
    }
    this.prisma.ensureConfigured();
    return this.prisma;
  }

  async generateCopiesWorkbook(query: ListMoviesQueryDto): Promise<Buffer> {
    const prisma = this.requirePrisma();
    const where = this.moviesService.buildWhereInput(query);

    const movies = await prisma.movie.findMany({
      where,
      include: {
        copies: {
          include: {
            purchaseBatch: { select: { title: true } },
          },
          orderBy: { createdAt: 'asc' },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'CineVault';
    workbook.created = new Date();

    const sheet = workbook.addWorksheet('CineVault Catalog');
    sheet.columns = [
      { header: 'Title', key: 'title', width: 32 },
      { header: 'Vietnamese Title', key: 'vietnameseTitle', width: 28 },
      { header: 'Release Year', key: 'releaseYear', width: 14 },
      { header: 'Home ID', key: 'homeCode', width: 16 },
      { header: 'Seller Catalog #', key: 'catalogNumber', width: 18 },
      { header: 'Format', key: 'format', width: 14 },
      { header: 'Audio Spec', key: 'audioSpec', width: 26 },
      { header: 'Edition', key: 'edition', width: 24 },
      { header: 'Purchase Batch', key: 'batch', width: 26 },
      { header: 'Price (VND)', key: 'price', width: 14 },
      { header: 'Notes', key: 'notes', width: 30 },
      { header: 'Raw Title', key: 'rawTitle', width: 40 },
    ];

    sheet.getRow(1).font = { bold: true };

    for (const movie of movies) {
      if (movie.copies.length === 0) {
        sheet.addRow({
          title: movie.title,
          vietnameseTitle: movie.vietnameseTitle ?? '',
          releaseYear: movie.releaseYear ?? '',
          homeCode: '',
          catalogNumber: '',
          format: '',
          audioSpec: '',
          edition: '',
          batch: '',
          price: '',
          notes: '',
          rawTitle: '',
        });
        continue;
      }

      for (const copy of movie.copies) {
        sheet.addRow({
          title: movie.title,
          vietnameseTitle: movie.vietnameseTitle ?? '',
          releaseYear: movie.releaseYear ?? '',
          homeCode: copy.homeCode ?? '',
          catalogNumber: copy.catalogNumber ?? '',
          format: copy.format ?? '',
          audioSpec: copy.audioSpec ?? '',
          edition: copy.edition ?? '',
          batch: copy.purchaseBatch?.title ?? '',
          price: copy.price ?? '',
          notes: copy.notes ?? '',
          rawTitle: copy.rawTitle ?? '',
        });
      }
    }

    const buffer = await workbook.xlsx.writeBuffer();
    return Buffer.from(buffer);
  }
}
