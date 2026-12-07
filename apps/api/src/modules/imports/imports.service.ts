import { randomUUID } from 'node:crypto';
import type {
  ImportColumnKey,
  ImportInspectResponseDto,
  ImportMapping,
  ImportPresetConfig,
  ImportPresetDto,
  ImportPreviewRowDto,
  ImportRecordDto,
  ParseImportResponseDto,
} from '@cine-vault/shared';
import {
  BadRequestException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import ExcelJS from 'exceljs';
import { I18nContext, I18nService } from 'nestjs-i18n';
import { PrismaService } from '../../database/prisma.service';
import type { Prisma } from '../../generated/prisma/client';
import { normalizeSearchText } from '../movies/movies.service';
import type { ConfirmImportDto } from './dto/confirm-import.dto';
import type { CreatePresetDto } from './dto/create-preset.dto';
import type { InspectImportDto } from './dto/inspect-import.dto';
import type { ParseImportDto } from './dto/parse-import.dto';
import {
  DEFAULT_CLEANER_CONFIG,
  DEFAULT_EXTRACTOR_CONFIG,
  runImportPipeline,
  validateSafeRegex,
} from './parsers/title-parser';

const HEADER_ALIASES: Record<ImportColumnKey, string[]> = {
  title: ['title', 'movie title', 'ten phim', 'phim', 'movie', 'name', 'danh sach', 'tieu de'],
  originalTitle: ['original title', 'original', 'ten goc'],
  vietnameseTitle: ['vietnamese title', 'vi title', 'ten viet', 'ten tieng viet'],
  releaseYear: ['year', 'release year', 'nam', 'nam phat hanh'],
  homeCode: [
    'home id',
    'home code',
    'id o nha',
    'ma o nha',
    'local id',
    'my id',
    'id nha',
    'ma nha',
    'stt',
  ],
  catalogNumber: [
    'catalog',
    'catalog number',
    'seller code',
    'vendor code',
    'ma so',
    'ma dia',
    'ma ban',
    'ma shop',
    'code',
    'ma',
  ],
  format: [
    'format',
    'quality',
    'resolution',
    'dinh dang',
    'chat luong',
    'do phan giai',
    'loai dia',
  ],
  audioSpec: ['audio', 'audio spec', 'am thanh', 'sound', 'codec'],
  edition: ['edition', 'version', 'phien ban', 'ban'],
  price: ['price', 'cost', 'gia', 'gia tien', 'vnd'],
  fileSizeMb: ['size', 'size mb', 'file size', 'dung luong', 'mb'],
  notes: ['notes', 'note', 'ghi chu', 'comment'],
};

const MAX_IMPORT_ROWS = 5000;
const BULK_INSERT_CHUNK_SIZE = 500;

function cellToString(value: ExcelJS.CellValue): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string') return value.trim();
  if (typeof value === 'number' || typeof value === 'boolean') return String(value).trim();
  if (value instanceof Date) return value.toISOString();
  if (typeof value === 'object') {
    if ('text' in value && typeof value.text === 'string') return value.text.trim();
    if ('result' in value && value.result !== undefined) return String(value.result).trim();
    if ('richText' in value && Array.isArray(value.richText)) {
      return value.richText
        .map((part) => part.text)
        .join('')
        .trim();
    }
  }
  return '';
}

function detectMapping(headers: string[], override?: ImportMapping): ImportMapping {
  const mapping: ImportMapping = {};
  const normalizedHeaders = headers.map((h) => ({
    raw: h,
    norm: normalizeSearchText(h),
  }));

  (Object.keys(HEADER_ALIASES) as ImportColumnKey[]).forEach((key) => {
    const manual = override?.[key];
    if (manual && headers.includes(manual)) {
      mapping[key] = manual;
      return;
    }

    const aliases = HEADER_ALIASES[key];
    const exactMatch = normalizedHeaders.find((h) => aliases.includes(h.norm));
    if (exactMatch) {
      mapping[key] = exactMatch.raw;
      return;
    }

    const partialMatch = normalizedHeaders.find((h) =>
      aliases.some((alias) => h.norm === alias || h.norm.includes(alias)),
    );
    if (partialMatch) {
      mapping[key] = partialMatch.raw;
    }
  });

  if (!mapping.title && headers.length > 0) {
    mapping.title = headers[0];
  }

  return mapping;
}

function detectHeaderRowIndex(worksheet: ExcelJS.Worksheet): number {
  const limit = Math.min(worksheet.actualRowCount, 15);
  for (let r = 1; r <= limit; r += 1) {
    const row = worksheet.getRow(r);
    let nonEmpty = 0;
    row.eachCell({ includeEmpty: false }, (cell) => {
      if (cellToString(cell.value)) nonEmpty += 1;
    });
    if (nonEmpty >= 2) {
      return r;
    }
  }
  for (let r = 1; r <= limit; r += 1) {
    const row = worksheet.getRow(r);
    let nonEmpty = 0;
    row.eachCell({ includeEmpty: false }, (cell) => {
      if (cellToString(cell.value)) nonEmpty += 1;
    });
    if (nonEmpty >= 1) {
      return r;
    }
  }
  return 1;
}

function extractHeaders(
  worksheet: ExcelJS.Worksheet,
  headerRowNumber: number,
): Array<{ colIndex: number; label: string }> {
  const headerRow = worksheet.getRow(headerRowNumber);
  const cols: Array<{ colIndex: number; label: string }> = [];
  const seen = new Map<string, number>();

  headerRow.eachCell({ includeEmpty: false }, (cell, colNumber) => {
    const text = cellToString(cell.value);
    if (!text) return;
    const count = seen.get(text) ?? 0;
    seen.set(text, count + 1);
    cols.push({
      colIndex: colNumber,
      label: count === 0 ? text : `${text} (${count + 1})`,
    });
  });

  return cols;
}

@Injectable()
export class ImportsService {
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

  private async loadWorkbook(fileBase64: string): Promise<ExcelJS.Workbook> {
    const cleanedBase64 = fileBase64.includes(',')
      ? fileBase64.slice(fileBase64.indexOf(',') + 1)
      : fileBase64;
    const buffer = Buffer.from(cleanedBase64, 'base64');
    const arrayBuffer = buffer.buffer.slice(
      buffer.byteOffset,
      buffer.byteOffset + buffer.byteLength,
    );

    const workbook = new ExcelJS.Workbook();
    try {
      await workbook.xlsx.load(arrayBuffer);
    } catch {
      const lang = I18nContext.current()?.lang;
      throw new BadRequestException(this.i18n.t('common.invalidImportFile', { lang }));
    }
    return workbook;
  }

  private resolveWorksheet(workbook: ExcelJS.Workbook, requestedSheetName?: string) {
    const nonEmptySheets = workbook.worksheets.filter((ws) => ws.actualRowCount > 0);
    const firstSheet = nonEmptySheets[0];
    if (!firstSheet) {
      const lang = I18nContext.current()?.lang;
      throw new BadRequestException(this.i18n.t('common.invalidImportFile', { lang }));
    }
    if (requestedSheetName) {
      const exact = nonEmptySheets.find((ws) => ws.name === requestedSheetName);
      if (exact) return { worksheet: exact, sheetNames: nonEmptySheets.map((s) => s.name) };
    }
    return { worksheet: firstSheet, sheetNames: nonEmptySheets.map((s) => s.name) };
  }

  async inspectWorkbook(dto: InspectImportDto): Promise<ImportInspectResponseDto> {
    const workbook = await this.loadWorkbook(dto.fileBase64);
    const { worksheet, sheetNames } = this.resolveWorksheet(workbook, dto.sheetName);

    const detectedHeaderRow = dto.headerRow ?? detectHeaderRowIndex(worksheet);
    const headerColumns = extractHeaders(worksheet, detectedHeaderRow);
    if (headerColumns.length === 0) {
      const lang = I18nContext.current()?.lang;
      throw new BadRequestException(this.i18n.t('common.invalidImportFile', { lang }));
    }

    const sampleRows: Array<Record<string, string>> = [];
    let totalDataRows = 0;
    const maxSheetRow = worksheet.rowCount;

    for (let r = detectedHeaderRow + 1; r <= maxSheetRow; r += 1) {
      const row = worksheet.getRow(r);
      let hasValue = false;
      const record: Record<string, string> = {};

      for (const col of headerColumns) {
        const val = cellToString(row.getCell(col.colIndex).value);
        if (val) hasValue = true;
        if (sampleRows.length < 8) {
          record[col.label] = val;
        }
      }

      if (hasValue) {
        totalDataRows += 1;
        if (sampleRows.length < 8) {
          sampleRows.push(record);
        }
      }
    }

    return {
      fileName: dto.fileName,
      sheetNames,
      activeSheet: worksheet.name,
      detectedHeaderRow,
      totalDataRows,
      headers: headerColumns.map((h) => h.label),
      sampleRows,
    };
  }

  async parseWorkbook(dto: ParseImportDto): Promise<ParseImportResponseDto> {
    const prisma = this.requirePrisma();
    const workbook = await this.loadWorkbook(dto.fileBase64);
    const { worksheet } = this.resolveWorksheet(workbook, dto.sheetName);

    const headerRowNumber =
      dto.headerRow ?? dto.pipelineConfig?.headerRow ?? detectHeaderRowIndex(worksheet);
    const headerColumns = extractHeaders(worksheet, headerRowNumber);
    if (headerColumns.length === 0) {
      const lang = I18nContext.current()?.lang;
      throw new BadRequestException(this.i18n.t('common.invalidImportFile', { lang }));
    }

    const headers = headerColumns.map((h) => h.label);
    const effectiveMappingInput = dto.mapping ?? dto.pipelineConfig?.mapping;
    const suggestedMapping = detectMapping(headers, effectiveMappingInput);

    const appliedConfig: ImportPresetConfig = {
      sheetName: worksheet.name,
      headerRow: headerRowNumber,
      mapping: suggestedMapping,
      extractors: {
        ...DEFAULT_EXTRACTOR_CONFIG,
        ...dto.pipelineConfig?.extractors,
        smartDiscTitle: {
          ...DEFAULT_EXTRACTOR_CONFIG.smartDiscTitle,
          ...dto.pipelineConfig?.extractors?.smartDiscTitle,
        },
      },
      cleaners: {
        ...DEFAULT_CLEANER_CONFIG,
        ...dto.pipelineConfig?.cleaners,
      },
      defaults: dto.pipelineConfig?.defaults,
    };

    if (
      appliedConfig.extractors.customRegex?.enabled &&
      appliedConfig.extractors.customRegex.pattern.trim()
    ) {
      try {
        validateSafeRegex(appliedConfig.extractors.customRegex.pattern);
      } catch (err) {
        throw new BadRequestException({
          code: 'INVALID_REGEX',
          message: err instanceof Error ? err.message : 'Invalid custom regex pattern.',
        });
      }
    }

    const [existingMovies, existingCopies] = await Promise.all([
      prisma.movie.findMany({
        select: { id: true, title: true, releaseYear: true, normalizedSearchText: true },
      }),
      prisma.movieCopy.findMany({
        where: { catalogNumber: { not: null } },
        select: { catalogNumber: true },
      }),
    ]);

    const existingMoviesByNormTitle = new Map<
      string,
      Array<{ id: string; title: string; releaseYear: number | null }>
    >();
    for (const m of existingMovies) {
      const norm = normalizeSearchText(m.title);
      const list = existingMoviesByNormTitle.get(norm) ?? [];
      list.push({ id: m.id, title: m.title, releaseYear: m.releaseYear });
      existingMoviesByNormTitle.set(norm, list);
    }

    const existingCatalogSet = new Set(
      existingCopies
        .map((c) => c.catalogNumber?.trim().toUpperCase())
        .filter((v): v is string => Boolean(v)),
    );

    const parsedRows: ImportPreviewRowDto[] = [];
    const totalWorksheetRowCount = worksheet.rowCount;
    const parseLimit = dto.sampleLimit
      ? Math.min(dto.sampleLimit, MAX_IMPORT_ROWS)
      : MAX_IMPORT_ROWS;
    let totalSheetRows = 0;

    for (let r = headerRowNumber + 1; r <= totalWorksheetRowCount; r += 1) {
      const row = worksheet.getRow(r);
      const rawCells: Record<string, string> = {};
      let hasAnyValue = false;

      for (const h of headerColumns) {
        const val = cellToString(row.getCell(h.colIndex).value);
        if (val) hasAnyValue = true;
        if (parsedRows.length < parseLimit) {
          rawCells[h.label] = val;
        }
      }

      if (!hasAnyValue) {
        continue;
      }

      totalSheetRows += 1;

      if (parsedRows.length >= parseLimit) {
        continue;
      }

      const mapped: Partial<Record<ImportColumnKey, string>> = {};
      (Object.keys(suggestedMapping) as ImportColumnKey[]).forEach((key) => {
        const header = suggestedMapping[key];
        if (header && rawCells[header]) {
          mapped[key] = rawCells[header];
        }
      });

      const out = runImportPipeline(
        { rawCells, mapped },
        {
          extractors: appliedConfig.extractors,
          cleaners: appliedConfig.cleaners,
          defaults: appliedConfig.defaults,
        },
      );

      let matchedMovieId: string | null = null;
      let matchedMovieTitle: string | null = null;
      if (out.title) {
        const normTitle = normalizeSearchText(out.title);
        const exactCandidates = existingMoviesByNormTitle.get(normTitle) ?? [];
        let match = exactCandidates.find((m) =>
          out.releaseYear && m.releaseYear ? m.releaseYear === out.releaseYear : true,
        );
        if (!match) {
          const normVi = out.vietnameseTitle ? normalizeSearchText(out.vietnameseTitle) : null;
          const fallback = existingMovies.find((m) => {
            const sameName =
              m.normalizedSearchText.includes(normTitle) ||
              (normVi ? m.normalizedSearchText.includes(normVi) : false);
            if (!sameName) return false;
            return out.releaseYear && m.releaseYear ? m.releaseYear === out.releaseYear : true;
          });
          if (fallback) {
            match = { id: fallback.id, title: fallback.title, releaseYear: fallback.releaseYear };
          }
        }
        if (match) {
          matchedMovieId = match.id;
          matchedMovieTitle = match.title;
        }
      }

      const duplicateCatalogWarning =
        out.catalogNumber && existingCatalogSet.has(out.catalogNumber.trim().toUpperCase())
          ? out.catalogNumber
          : null;

      parsedRows.push({
        rowNumber: r,
        rawTitle: out.rawTitle,
        title: out.title,
        originalTitle: out.originalTitle,
        vietnameseTitle: out.vietnameseTitle,
        releaseYear: out.releaseYear,
        homeCode: out.homeCode,
        catalogNumber: out.catalogNumber,
        format: out.format,
        audioSpec: out.audioSpec,
        edition: out.edition,
        price: out.price,
        fileSizeMb: out.fileSizeMb,
        notes: out.notes,
        matchedMovieId,
        matchedMovieTitle,
        parseConfidence: out.parseConfidence,
        parseWarnings: out.parseWarnings,
        duplicateCatalogWarning,
        error: out.title ? null : 'Missing movie title',
      });
    }

    return {
      fileName: dto.fileName,
      sheetName: worksheet.name,
      headerRow: headerRowNumber,
      headers,
      suggestedMapping,
      appliedConfig,
      totalSheetRows,
      truncated: totalSheetRows > MAX_IMPORT_ROWS,
      totalRows: parsedRows.length,
      rows: parsedRows,
    };
  }

  async listPresets(ownerId: string): Promise<ImportPresetDto[]> {
    const prisma = this.requirePrisma();
    const presets = await prisma.importPreset.findMany({
      where: { ownerId },
      orderBy: { updatedAt: 'desc' },
    });

    return presets.map((preset) => ({
      id: preset.id,
      name: preset.name,
      vendor: preset.vendor,
      config: preset.config as unknown as ImportPresetConfig,
      createdAt: preset.createdAt.toISOString(),
      updatedAt: preset.updatedAt.toISOString(),
    }));
  }

  async savePreset(ownerId: string, dto: CreatePresetDto): Promise<ImportPresetDto> {
    const prisma = this.requirePrisma();
    const saved = await prisma.importPreset.upsert({
      where: {
        ownerId_name: {
          ownerId,
          name: dto.name,
        },
      },
      update: {
        vendor: dto.vendor || null,
        config: dto.config as unknown as Prisma.InputJsonValue,
      },
      create: {
        ownerId,
        name: dto.name,
        vendor: dto.vendor || null,
        config: dto.config as unknown as Prisma.InputJsonValue,
      },
    });

    return {
      id: saved.id,
      name: saved.name,
      vendor: saved.vendor,
      config: saved.config as unknown as ImportPresetConfig,
      createdAt: saved.createdAt.toISOString(),
      updatedAt: saved.updatedAt.toISOString(),
    };
  }

  async deletePreset(ownerId: string, id: string) {
    const prisma = this.requirePrisma();
    const existing = await prisma.importPreset.findFirst({
      where: { id, ownerId },
      select: { id: true },
    });
    if (!existing) {
      throw new NotFoundException(`Import preset "${id}" was not found.`);
    }
    await prisma.importPreset.delete({ where: { id } });
    return { deleted: true, id };
  }

  async confirmImport(ownerId: string, dto: ConfirmImportDto) {
    const prisma = this.requirePrisma();
    const validRows = dto.rows.filter((r) => Boolean(r.title?.trim()));
    const skippedRows = dto.skippedRowsCount ?? dto.rows.length - validRows.length;

    const computedTotalPrice =
      dto.totalPrice ?? validRows.reduce((sum, r) => sum + (r.price ?? 0), 0);

    // Pre-load existing movies once outside the transaction for fast in-memory matching
    const existingMovies = await prisma.movie.findMany({
      select: {
        id: true,
        ownerId: true,
        title: true,
        originalTitle: true,
        vietnameseTitle: true,
        releaseYear: true,
        normalizedSearchText: true,
        overview: true,
        genres: true,
        runtimeMinutes: true,
        tmdbId: true,
        imdbId: true,
        posterUrl: true,
        backdropUrl: true,
        tmdbRating: true,
        director: true,
        cast: true,
        enrichedAt: true,
      },
    });

    type ExistingMovieRecord = (typeof existingMovies)[number];
    const byId = new Map<string, ExistingMovieRecord>();
    const byTmdbId = new Map<number, string>();
    const byNormTitleYear = new Map<string, string>();
    const byNormTitle = new Map<string, string>();

    for (const m of existingMovies) {
      byId.set(m.id, m);
      if (m.ownerId === ownerId && m.tmdbId) {
        byTmdbId.set(m.tmdbId, m.id);
      }
      const norm = normalizeSearchText(m.title);
      if (norm) {
        if (m.releaseYear) {
          byNormTitleYear.set(`${norm}::${m.releaseYear}`, m.id);
        }
        if (!byNormTitle.has(norm)) {
          byNormTitle.set(norm, m.id);
        }
      }
    }

    const moviesToCreate: Prisma.MovieCreateManyInput[] = [];
    const backfillUpdates = new Map<string, Prisma.MovieUpdateInput>();
    const copiesToCreate: Prisma.MovieCopyCreateManyInput[] = [];

    // Resolve batchId upfront if continuing an existing chunked import, or generate one
    const batchId = dto.existingBatchId ?? randomUUID();

    for (const row of validRows) {
      let movieId = row.matchedMovieId && byId.has(row.matchedMovieId) ? row.matchedMovieId : null;

      if (!movieId && row.tmdbId) {
        movieId = byTmdbId.get(row.tmdbId) ?? null;
      }

      const normTitle = normalizeSearchText(row.title);
      if (!movieId && normTitle) {
        if (row.releaseYear) {
          movieId = byNormTitleYear.get(`${normTitle}::${row.releaseYear}`) ?? null;
        }
        if (!movieId) {
          movieId = byNormTitle.get(normTitle) ?? null;
        }
      }

      if (movieId) {
        const existingMovie = byId.get(movieId);
        if (
          existingMovie &&
          (row.tmdbId || row.posterUrl || row.overview) &&
          !backfillUpdates.has(movieId)
        ) {
          const nextOriginal = existingMovie.originalTitle || row.originalTitle || null;
          const nextVi = existingMovie.vietnameseTitle || row.vietnameseTitle || null;
          const searchable = [existingMovie.title, nextOriginal, nextVi].filter(Boolean).join(' ');

          backfillUpdates.set(movieId, {
            originalTitle: nextOriginal,
            vietnameseTitle: nextVi,
            releaseYear: existingMovie.releaseYear ?? row.releaseYear ?? null,
            overview: existingMovie.overview || row.overview || null,
            genres: existingMovie.genres.length > 0 ? existingMovie.genres : (row.genres ?? []),
            runtimeMinutes: existingMovie.runtimeMinutes ?? row.runtimeMinutes ?? null,
            tmdbId: existingMovie.tmdbId ?? row.tmdbId ?? null,
            imdbId: existingMovie.imdbId || row.imdbId || null,
            posterUrl: existingMovie.posterUrl || row.posterUrl || null,
            backdropUrl: existingMovie.backdropUrl || row.backdropUrl || null,
            tmdbRating: existingMovie.tmdbRating ?? row.tmdbRating ?? null,
            director: existingMovie.director || row.director || null,
            cast: existingMovie.cast.length > 0 ? existingMovie.cast : (row.cast ?? []),
            enrichedAt: existingMovie.enrichedAt ?? (row.tmdbId ? new Date() : null),
            normalizedSearchText: normalizeSearchText(searchable),
          });
        }
      } else {
        movieId = randomUUID();
        const searchable = [row.title, row.originalTitle, row.vietnameseTitle]
          .filter(Boolean)
          .join(' ');
        const now = new Date();
        moviesToCreate.push({
          id: movieId,
          ownerId,
          title: row.title,
          originalTitle: row.originalTitle || null,
          vietnameseTitle: row.vietnameseTitle || null,
          releaseYear: row.releaseYear ?? null,
          overview: row.overview || null,
          genres: row.genres ?? [],
          runtimeMinutes: row.runtimeMinutes ?? null,
          tmdbId: row.tmdbId ?? null,
          imdbId: row.imdbId || null,
          posterUrl: row.posterUrl || null,
          backdropUrl: row.backdropUrl || null,
          tmdbRating: row.tmdbRating ?? null,
          director: row.director || null,
          cast: row.cast ?? [],
          enrichedAt: row.tmdbId ? now : null,
          normalizedSearchText: normalizeSearchText(searchable),
        });

        // Register in lookup maps so duplicate rows in the same batch share this movie
        if (row.tmdbId) {
          byTmdbId.set(row.tmdbId, movieId);
        }
        if (normTitle) {
          if (row.releaseYear) {
            byNormTitleYear.set(`${normTitle}::${row.releaseYear}`, movieId);
          }
          if (!byNormTitle.has(normTitle)) {
            byNormTitle.set(normTitle, movieId);
          }
        }
      }

      copiesToCreate.push({
        ownerId,
        movieId,
        purchaseBatchId: batchId,
        homeCode: row.homeCode || null,
        catalogNumber: row.catalogNumber || null,
        format: row.format || null,
        audioSpec: row.audioSpec || null,
        edition: row.edition || null,
        rawTitle: row.rawTitle || null,
        price: row.price ?? null,
        fileSizeMb: row.fileSizeMb ?? null,
        notes: row.notes || null,
      });
    }

    const createdMovies = moviesToCreate.length;
    const createdCopies = copiesToCreate.length;

    return prisma.$transaction(
      async (tx) => {
        if (dto.existingBatchId) {
          const existingBatch = await tx.purchaseBatch.findUnique({
            where: { id: dto.existingBatchId },
            select: { id: true },
          });
          if (!existingBatch) {
            throw new NotFoundException(`Purchase batch "${dto.existingBatchId}" was not found.`);
          }
        } else {
          await tx.purchaseBatch.create({
            data: {
              id: batchId,
              ownerId,
              title: dto.batchTitle,
              vendor: dto.vendor || null,
              purchasedAt: dto.purchasedAt ? new Date(dto.purchasedAt) : new Date(),
              totalPrice: computedTotalPrice > 0 ? computedTotalPrice : null,
              notes: `Imported from ${dto.fileName}`,
            },
          });
        }

        for (let i = 0; i < moviesToCreate.length; i += BULK_INSERT_CHUNK_SIZE) {
          await tx.movie.createMany({
            data: moviesToCreate.slice(i, i + BULK_INSERT_CHUNK_SIZE),
          });
        }

        const backfillEntries = Array.from(backfillUpdates.entries());
        for (let i = 0; i < backfillEntries.length; i += 10) {
          await Promise.all(
            backfillEntries
              .slice(i, i + 10)
              .map(([id, data]) => tx.movie.update({ where: { id }, data })),
          );
        }

        for (let i = 0; i < copiesToCreate.length; i += BULK_INSERT_CHUNK_SIZE) {
          await tx.movieCopy.createMany({
            data: copiesToCreate.slice(i, i + BULK_INSERT_CHUNK_SIZE),
          });
        }

        const importRecord = dto.existingImportRecordId
          ? await tx.importRecord.update({
              where: { id: dto.existingImportRecordId },
              data: {
                totalRows: { increment: dto.rows.length },
                createdMovies: { increment: createdMovies },
                createdCopies: { increment: createdCopies },
                skippedRows: { increment: skippedRows },
              },
              include: {
                purchaseBatch: { select: { title: true } },
              },
            })
          : await tx.importRecord.create({
              data: {
                ownerId,
                fileName: dto.fileName,
                status: 'completed',
                totalRows: dto.rows.length,
                createdMovies,
                createdCopies,
                skippedRows,
                purchaseBatchId: batchId,
              },
              include: {
                purchaseBatch: { select: { title: true } },
              },
            });

        return {
          importRecord: {
            id: importRecord.id,
            fileName: importRecord.fileName,
            status: importRecord.status,
            totalRows: importRecord.totalRows,
            createdMovies: importRecord.createdMovies,
            createdCopies: importRecord.createdCopies,
            skippedRows: importRecord.skippedRows,
            purchaseBatchId: importRecord.purchaseBatchId,
            purchaseBatchTitle: importRecord.purchaseBatch?.title ?? null,
            createdAt: importRecord.createdAt.toISOString(),
          } satisfies ImportRecordDto,
        };
      },
      { maxWait: 15000, timeout: 60000 },
    );
  }

  async listImports(): Promise<ImportRecordDto[]> {
    const prisma = this.requirePrisma();
    const records = await prisma.importRecord.findMany({
      include: {
        purchaseBatch: { select: { title: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return records.map((r) => ({
      id: r.id,
      fileName: r.fileName,
      status: r.status,
      totalRows: r.totalRows,
      createdMovies: r.createdMovies,
      createdCopies: r.createdCopies,
      skippedRows: r.skippedRows,
      purchaseBatchId: r.purchaseBatchId,
      purchaseBatchTitle: r.purchaseBatch?.title ?? null,
      createdAt: r.createdAt.toISOString(),
    }));
  }
}
