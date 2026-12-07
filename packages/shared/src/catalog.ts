import type { MovieItemDto } from './movies';

export interface PurchaseBatchSummaryDto {
  id: string;
  title: string;
  vendor: string | null;
  purchasedAt: string;
  totalPrice: number | null;
  notes: string | null;
  copyCount: number;
  createdAt: string;
}

export interface PurchaseBatchCopyDto {
  id: string;
  movieId: string;
  movieTitle: string;
  releaseYear: number | null;
  homeCode: string | null;
  catalogNumber: string | null;
  format: string | null;
  audioSpec: string | null;
  edition: string | null;
  price: number | null;
  fileSizeMb: number | null;
}

export interface PurchaseBatchDetailDto extends PurchaseBatchSummaryDto {
  copies: PurchaseBatchCopyDto[];
}

export interface ImportRecordDto {
  id: string;
  fileName: string;
  status: string;
  totalRows: number;
  createdMovies: number;
  createdCopies: number;
  skippedRows: number;
  purchaseBatchId: string | null;
  purchaseBatchTitle: string | null;
  createdAt: string;
}

export type ImportColumnKey =
  | 'title'
  | 'originalTitle'
  | 'vietnameseTitle'
  | 'releaseYear'
  | 'homeCode'
  | 'catalogNumber'
  | 'format'
  | 'audioSpec'
  | 'edition'
  | 'price'
  | 'fileSizeMb'
  | 'notes';

export type ImportMapping = Partial<Record<ImportColumnKey, string>>;

export interface ImportExtractorConfig {
  smartDiscTitle: {
    enabled: boolean;
    sourceKey: 'title' | string;
    extractCatalogNumber: boolean;
    extractReleaseYear: boolean;
    extractVietnameseTitle: boolean;
    extractFormat: boolean;
    extractAudioSpec: boolean;
    extractEdition: boolean;
    overwriteMapped: boolean;
  };
  delimiterSplit?: {
    enabled: boolean;
    sourceHeader: string;
    delimiter: string;
    targets: Array<ImportColumnKey | null>;
  };
  customRegex?: {
    enabled: boolean;
    sourceHeader: string;
    pattern: string;
  };
}

export interface ImportCleanerConfig {
  trimWhitespace: boolean;
  normalizeTitleCase: boolean;
  normalizeCurrency: boolean;
}

export interface ImportDefaultsConfig {
  homeCode?: string;
  catalogNumber?: string;
  format?: string;
  audioSpec?: string;
  edition?: string;
  price?: number | null;
  fileSizeMb?: number | null;
  notes?: string;
  releaseYear?: number | null;
  overwriteExisting?: boolean;
}

export interface ImportPresetConfig {
  sheetName?: string;
  headerRow: number;
  mapping: ImportMapping;
  extractors: ImportExtractorConfig;
  cleaners: ImportCleanerConfig;
  defaults?: ImportDefaultsConfig;
}

export interface ImportPresetDto {
  id: string;
  name: string;
  vendor: string | null;
  config: ImportPresetConfig;
  createdAt: string;
  updatedAt: string;
}

export interface ImportInspectResponseDto {
  fileName: string;
  sheetNames: string[];
  activeSheet: string;
  detectedHeaderRow: number;
  totalDataRows: number;
  headers: string[];
  sampleRows: Array<Record<string, string>>;
}

export interface ImportPreviewRowDto {
  rowNumber: number;
  rawTitle: string | null;
  title: string;
  originalTitle: string | null;
  vietnameseTitle: string | null;
  releaseYear: number | null;
  homeCode: string | null;
  catalogNumber: string | null;
  format: string | null;
  audioSpec: string | null;
  edition: string | null;
  price: number | null;
  fileSizeMb: number | null;
  notes: string | null;
  matchedMovieId: string | null;
  matchedMovieTitle: string | null;
  parseConfidence: 'high' | 'medium' | 'low';
  parseWarnings: string[];
  duplicateCatalogWarning: string | null;
  error: string | null;
  tmdbId?: number | null;
  imdbId?: string | null;
  posterUrl?: string | null;
  backdropUrl?: string | null;
  tmdbRating?: number | null;
  overview?: string | null;
  genres?: string[];
  runtimeMinutes?: number | null;
  director?: string | null;
  cast?: string[];
}

export interface ParseImportResponseDto {
  fileName: string;
  sheetName: string;
  headerRow: number;
  headers: string[];
  suggestedMapping: ImportMapping;
  appliedConfig: ImportPresetConfig;
  totalSheetRows: number;
  truncated: boolean;
  totalRows: number;
  rows: ImportPreviewRowDto[];
}

export interface WatchlistItemDto {
  id: string;
  movieId: string;
  priority: string;
  notes: string | null;
  createdAt: string;
  movie: MovieItemDto;
}

export interface CollectionDto {
  id: string;
  name: string;
  description: string | null;
  movieCount: number;
  movies: MovieItemDto[];
  createdAt: string;
}

export interface DashboardSummaryDto {
  totalMovies: number;
  totalCopies: number;
  totalBatches: number;
  totalSpendVnd: number;
  enrichedMoviesCount: number;
  distinctFormatsCount: number;
  watchlistCount: number;
  collectionsCount: number;
  formatBreakdown: Array<{ format: string; count: number }>;
  recentMovies: MovieItemDto[];
  recentPurchases: PurchaseBatchSummaryDto[];
}
