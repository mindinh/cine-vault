import type { I18nService } from 'nestjs-i18n';
import type { PrismaService } from '../../database/prisma.service';
import { ImportsService } from './imports.service';

describe('ImportsService bulk confirmImport', () => {
  const i18nMock = { t: jest.fn((k: string) => k) } as unknown as I18nService;

  it('inserts 600 rows using bulk createMany in <= 500 chunks and deduplicates repeated titles in the same batch', async () => {
    const txMock = {
      purchaseBatch: {
        create: jest.fn().mockResolvedValue({ id: 'batch-1', title: 'Big Haul' }),
        findUnique: jest.fn(),
      },
      movie: {
        createMany: jest.fn().mockResolvedValue({ count: 0 }),
        update: jest.fn(),
      },
      movieCopy: {
        createMany: jest.fn().mockResolvedValue({ count: 0 }),
      },
      importRecord: {
        create: jest.fn().mockImplementation(async ({ data }) => ({
          id: 'rec-1',
          ...data,
          purchaseBatch: { title: 'Big Haul' },
          createdAt: new Date('2026-12-06T00:00:00Z'),
        })),
      },
    };

    const prismaMock = {
      ensureConfigured: jest.fn(),
      movie: { findMany: jest.fn().mockResolvedValue([]) },
      $transaction: jest.fn(async (cb: (tx: typeof txMock) => Promise<unknown>) => cb(txMock)),
    } as unknown as PrismaService;

    const service = new ImportsService(prismaMock, i18nMock);

    // 600 rows where rows 0 and 1 share the exact same title (should create 599 unique movies and 600 copies)
    const rows = Array.from({ length: 600 }, (_, idx) => ({
      title: idx === 1 ? 'Movie 0' : `Movie ${idx}`,
      releaseYear: null,
      homeCode: `H${idx}`,
      catalogNumber: `B${idx}`,
      format: '2D 25G',
      audioSpec: null,
      edition: null,
      price: null,
      fileSizeMb: null,
      notes: null,
      matchedMovieId: null,
    }));

    const result = await service.confirmImport('owner-1', {
      fileName: 'big.xlsx',
      batchTitle: 'Big Haul',
      rows,
    });

    expect(result.importRecord.createdMovies).toBe(599);
    expect(result.importRecord.createdCopies).toBe(600);
    // 599 movies -> 2 createMany batches (500 + 99), 600 copies -> 2 createMany batches (500 + 100)
    expect(txMock.movie.createMany).toHaveBeenCalledTimes(2);
    expect(txMock.movieCopy.createMany).toHaveBeenCalledTimes(2);
    expect(txMock.movie.createMany.mock.calls[0][0].data).toHaveLength(500);
    expect(txMock.movie.createMany.mock.calls[1][0].data).toHaveLength(99);
    expect(txMock.movieCopy.createMany.mock.calls[0][0].data).toHaveLength(500);
    expect(txMock.movieCopy.createMany.mock.calls[0][0].data[0]).toEqual(
      expect.objectContaining({
        homeCode: 'H0',
        catalogNumber: 'B0',
      }),
    );
    expect(txMock.movieCopy.createMany.mock.calls[1][0].data).toHaveLength(100);
  });

  it('appends a subsequent chunk to existingBatchId and increments existingImportRecordId', async () => {
    const txMock = {
      purchaseBatch: {
        create: jest.fn(),
        findUnique: jest.fn().mockResolvedValue({ id: 'batch-existing' }),
      },
      movie: {
        createMany: jest.fn().mockResolvedValue({ count: 2 }),
        update: jest.fn(),
      },
      movieCopy: {
        createMany: jest.fn().mockResolvedValue({ count: 2 }),
      },
      importRecord: {
        create: jest.fn(),
        update: jest.fn().mockResolvedValue({
          id: 'rec-existing',
          fileName: 'big.xlsx',
          status: 'completed',
          totalRows: 252,
          createdMovies: 202,
          createdCopies: 252,
          skippedRows: 0,
          purchaseBatchId: 'batch-existing',
          purchaseBatch: { title: 'Big Haul' },
          createdAt: new Date('2026-12-06T00:00:00Z'),
        }),
      },
    };

    const prismaMock = {
      ensureConfigured: jest.fn(),
      movie: { findMany: jest.fn().mockResolvedValue([]) },
      $transaction: jest.fn(async (cb: (tx: typeof txMock) => Promise<unknown>) => cb(txMock)),
    } as unknown as PrismaService;

    const service = new ImportsService(prismaMock, i18nMock);

    const result = await service.confirmImport('owner-1', {
      fileName: 'big.xlsx',
      batchTitle: 'Big Haul',
      existingBatchId: 'batch-existing',
      existingImportRecordId: 'rec-existing',
      rows: [
        { title: 'Alpha', releaseYear: 2020 },
        { title: 'Beta', releaseYear: 2021 },
      ],
    });

    expect(txMock.purchaseBatch.create).not.toHaveBeenCalled();
    expect(txMock.importRecord.create).not.toHaveBeenCalled();
    expect(txMock.importRecord.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'rec-existing' },
        data: {
          totalRows: { increment: 2 },
          createdMovies: { increment: 2 },
          createdCopies: { increment: 2 },
          skippedRows: { increment: 0 },
        },
      }),
    );
    expect(result.importRecord.createdCopies).toBe(252);
  });
});
