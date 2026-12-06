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
  catalogNumber: ['catalog', 'catalog number', 'code', 'ma so', 'ma dia', 'ma', 'stt'],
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

const MAX_IMPORT_ROWS = 2000;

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

  // Fallback: if no title column detected and there is at least one column, use the first non-empty column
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
  // Single-column sheet fallback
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
    const maxSampleRow = Math.min(worksheet.actualRowCount, detectedHeaderRow + 8);
    for (let r = detectedHeaderRow + 1; r <= maxSampleRow; r += 1) {
      const row = worksheet.getRow(r);
      const record: Record<string, string> = {};
      let hasValue = false;
      for (const col of headerColumns) {
        const val = cellToString(row.getCell(col.colIndex).value);
        if (val) hasValue = true;
        record[col.label] = val;
      }
      if (hasValue) {
        sampleRows.push(record);
      }
    }

    return {
      fileName: dto.fileName,
      sheetNames,
      activeSheet: worksheet.name,
      detectedHeaderRow,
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
    const colIndexByHeader = new Map<string, number>();
    for (const h of headerColumns) {
      colIndexByHeader.set(h.label, h.colIndex);
    }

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

    const existingCatalogSet = new Set(
      existingCopies
        .map((c) => c.catalogNumber?.trim().toUpperCase())
        .filter((v): v is string => Boolean(v)),
    );

    const parsedRows: ImportPreviewRowDto[] = [];
    const maxRow = Math.min(worksheet.actualRowCount, headerRowNumber + MAX_IMPORT_ROWS);

    for (let r = headerRowNumber + 1; r <= maxRow; r += 1) {
      const row = worksheet.getRow(r);
      const rawCells: Record<string, string> = {};
      let hasAnyValue = false;

      for (const h of headerColumns) {
        const val = cellToString(row.getCell(h.colIndex).value);
        if (val) hasAnyValue = true;
        rawCells[h.label] = val;
      }

      if (!hasAnyValue) {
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
        { extractors: appliedConfig.extractors, cleaners: appliedConfig.cleaners },
      );

      let matchedMovieId: string | null = null;
      let matchedMovieTitle: string | null = null;
      if (out.title) {
        const normTitle = normalizeSearchText(out.title);
        const normVi = out.vietnameseTitle ? normalizeSearchText(out.vietnameseTitle) : null;
        const match = existingMovies.find((m) => {
          const mNorm = normalizeSearchText(m.title);
          const sameName =
            mNorm === normTitle ||
            m.normalizedSearchText.includes(normTitle) ||
            (normVi ? m.normalizedSearchText.includes(normVi) : false);
          if (!sameName) return false;
          if (out.releaseYear && m.releaseYear) {
            return m.releaseYear === out.releaseYear;
          }
          return true;
        });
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
    const skippedRows = dto.rows.length - validRows.length;

    const computedTotalPrice =
      dto.totalPrice ?? validRows.reduce((sum, r) => sum + (r.price ?? 0), 0);

    return prisma.$transaction(async (tx) => {
      const batch = await tx.purchaseBatch.create({
        data: {
          ownerId,
          title: dto.batchTitle,
          vendor: dto.vendor || null,
          purchasedAt: dto.purchasedAt ? new Date(dto.purchasedAt) : new Date(),
          totalPrice: computedTotalPrice > 0 ? computedTotalPrice : null,
          notes: `Imported from ${dto.fileName}`,
        },
      });

      let createdMovies = 0;
      let createdCopies = 0;

      for (const row of validRows) {
        let movieId = row.matchedMovieId || null;

        if (movieId) {
          const exists = await tx.movie.findUnique({
            where: { id: movieId },
            select: { id: true },
          });
          if (!exists) {
            movieId = null;
          }
        }

        // Deduplicate by (ownerId, tmdbId) when TMDB enrichment identified a match
        if (!movieId && row.tmdbId) {
          const byTmdb = await tx.movie.findFirst({
            where: { ownerId, tmdbId: row.tmdbId },
            select: { id: true },
          });
          if (byTmdb) {
            movieId = byTmdb.id;
          }
        }

        // Deduplicate by normalized title + releaseYear
        if (!movieId) {
          const normTitle = normalizeSearchText(row.title);
          const candidate = await tx.movie.findFirst({
            where: {
              normalizedSearchText: { contains: normTitle, mode: 'insensitive' },
              ...(row.releaseYear ? { releaseYear: row.releaseYear } : {}),
            },
            select: { id: true },
          });
          if (candidate) {
            movieId = candidate.id;
          }
        }

        if (movieId) {
          // Backfill empty TMDB fields only (overwrite: false semantics)
          if (row.tmdbId || row.posterUrl || row.overview) {
            const existingMovie = await tx.movie.findUnique({ where: { id: movieId } });
            if (existingMovie) {
              const nextOriginal = existingMovie.originalTitle || row.originalTitle || null;
              const nextVi = existingMovie.vietnameseTitle || row.vietnameseTitle || null;
              const searchable = [existingMovie.title, nextOriginal, nextVi]
                .filter(Boolean)
                .join(' ');

              await tx.movie.update({
                where: { id: movieId },
                data: {
                  originalTitle: nextOriginal,
                  vietnameseTitle: nextVi,
                  releaseYear: existingMovie.releaseYear ?? row.releaseYear ?? null,
                  overview: existingMovie.overview || row.overview || null,
                  genres:
                    existingMovie.genres.length > 0 ? existingMovie.genres : (row.genres ?? []),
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
                },
              });
            }
          }
        } else {
          const searchable = [row.title, row.originalTitle, row.vietnameseTitle]
            .filter(Boolean)
            .join(' ');
          const movie = await tx.movie.create({
            data: {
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
              enrichedAt: row.tmdbId ? new Date() : null,
              normalizedSearchText: normalizeSearchText(searchable),
            },
          });
          movieId = movie.id;
          createdMovies += 1;
        }

        await tx.movieCopy.create({
          data: {
            ownerId,
            movieId,
            purchaseBatchId: batch.id,
            catalogNumber: row.catalogNumber || null,
            format: row.format || null,
            audioSpec: row.audioSpec || null,
            edition: row.edition || null,
            rawTitle: row.rawTitle || null,
            price: row.price ?? null,
            fileSizeMb: row.fileSizeMb ?? null,
            notes: row.notes || null,
          },
        });
        createdCopies += 1;
      }

      const importRecord = await tx.importRecord.create({
        data: {
          ownerId,
          fileName: dto.fileName,
          status: 'completed',
          totalRows: dto.rows.length,
          createdMovies,
          createdCopies,
          skippedRows,
          purchaseBatchId: batch.id,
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
    });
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
