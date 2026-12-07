import { Transform, Type } from 'class-transformer';
import {
  IsArray,
  IsDateString,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { i18nValidationMessage } from 'nestjs-i18n';

const trimString = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

const trimAndClamp =
  (maxLen: number) =>
  ({ value }: { value: unknown }) => {
    if (typeof value !== 'string') return value;
    const trimmed = value.trim();
    if (!trimmed) return null;
    return trimmed.length > maxLen ? trimmed.slice(0, maxLen) : trimmed;
  };

const toOptionalNumber = ({ value }: { value: unknown }): number | null => {
  if (value === null || value === undefined || value === '') return null;
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
};

const toOptionalInt = ({ value }: { value: unknown }): number | null => {
  const num = toOptionalNumber({ value });
  return num === null ? null : Math.trunc(num);
};

export class ConfirmImportRowDto {
  @Transform(trimString)
  @IsString({ message: i18nValidationMessage('validation.isString') })
  @IsNotEmpty({ message: i18nValidationMessage('validation.isNotEmpty') })
  @MaxLength(300)
  title!: string;

  @Transform(trimAndClamp(500))
  @IsOptional()
  @IsString()
  @MaxLength(500)
  rawTitle?: string | null;

  @Transform(trimAndClamp(300))
  @IsOptional()
  @IsString()
  @MaxLength(300)
  originalTitle?: string | null;

  @Transform(trimAndClamp(300))
  @IsOptional()
  @IsString()
  @MaxLength(300)
  vietnameseTitle?: string | null;

  @IsOptional()
  @Transform(toOptionalInt)
  @IsInt()
  @Min(1800)
  @Max(9999)
  releaseYear?: number | null;

  @Transform(trimAndClamp(64))
  @IsOptional()
  @IsString()
  @MaxLength(64)
  homeCode?: string | null;

  @Transform(trimAndClamp(64))
  @IsOptional()
  @IsString()
  @MaxLength(64)
  catalogNumber?: string | null;

  @Transform(trimAndClamp(100))
  @IsOptional()
  @IsString()
  @MaxLength(100)
  format?: string | null;

  @Transform(trimAndClamp(200))
  @IsOptional()
  @IsString()
  @MaxLength(200)
  audioSpec?: string | null;

  @Transform(trimAndClamp(160))
  @IsOptional()
  @IsString()
  @MaxLength(160)
  edition?: string | null;

  @IsOptional()
  @Transform(toOptionalInt)
  @IsInt()
  @Min(0)
  price?: number | null;

  @IsOptional()
  @Transform(toOptionalInt)
  @IsInt()
  @Min(0)
  fileSizeMb?: number | null;

  @Transform(trimAndClamp(1000))
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string | null;

  @IsOptional()
  @IsUUID('4')
  matchedMovieId?: string | null;

  @IsOptional()
  @Transform(toOptionalInt)
  @IsInt()
  @Min(1)
  tmdbId?: number | null;

  @Transform(trimAndClamp(32))
  @IsOptional()
  @IsString()
  @MaxLength(32)
  imdbId?: string | null;

  @Transform(trimAndClamp(500))
  @IsOptional()
  @IsString()
  @MaxLength(500)
  posterUrl?: string | null;

  @Transform(trimAndClamp(500))
  @IsOptional()
  @IsString()
  @MaxLength(500)
  backdropUrl?: string | null;

  @IsOptional()
  @Transform(toOptionalNumber)
  @IsNumber()
  tmdbRating?: number | null;

  @Transform(trimAndClamp(5000))
  @IsOptional()
  @IsString()
  @MaxLength(5000)
  overview?: string | null;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  genres?: string[];

  @IsOptional()
  @Transform(toOptionalInt)
  @IsInt()
  @Min(1)
  runtimeMinutes?: number | null;

  @Transform(trimAndClamp(200))
  @IsOptional()
  @IsString()
  @MaxLength(200)
  director?: string | null;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  cast?: string[];
}

export class ConfirmImportDto {
  @Transform(trimString)
  @IsString({ message: i18nValidationMessage('validation.isString') })
  @IsNotEmpty({ message: i18nValidationMessage('validation.isNotEmpty') })
  @MaxLength(260)
  fileName!: string;

  @Transform(trimString)
  @IsString({ message: i18nValidationMessage('validation.isString') })
  @IsNotEmpty({ message: i18nValidationMessage('validation.isNotEmpty') })
  @MaxLength(200)
  batchTitle!: string;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @MaxLength(160)
  vendor?: string;

  @IsOptional()
  @IsDateString()
  purchasedAt?: string;

  @IsOptional()
  @Transform(toOptionalInt)
  @IsInt()
  @Min(0)
  totalPrice?: number | null;

  @IsOptional()
  @IsUUID('4')
  existingBatchId?: string;

  @IsOptional()
  @IsUUID('4')
  existingImportRecordId?: string;

  @IsOptional()
  @Transform(toOptionalInt)
  @IsInt()
  @Min(0)
  skippedRowsCount?: number | null;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ConfirmImportRowDto)
  rows!: ConfirmImportRowDto[];
}
