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

export class ConfirmImportRowDto {
  @Transform(trimString)
  @IsString({ message: i18nValidationMessage('validation.isString') })
  @IsNotEmpty({ message: i18nValidationMessage('validation.isNotEmpty') })
  title!: string;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  rawTitle?: string | null;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  originalTitle?: string | null;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  vietnameseTitle?: string | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1800)
  @Max(9999)
  releaseYear?: number | null;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @MaxLength(32)
  catalogNumber?: string | null;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @MaxLength(64)
  format?: string | null;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @MaxLength(120)
  audioSpec?: string | null;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @MaxLength(64)
  edition?: string | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  price?: number | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  fileSizeMb?: number | null;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string | null;

  @IsOptional()
  @IsUUID('4')
  matchedMovieId?: string | null;

  // Optional TMDB metadata populated in Step 3 Review
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  tmdbId?: number | null;

  @IsOptional()
  @IsString()
  imdbId?: string | null;

  @IsOptional()
  @IsString()
  posterUrl?: string | null;

  @IsOptional()
  @IsString()
  backdropUrl?: string | null;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  tmdbRating?: number | null;

  @IsOptional()
  @IsString()
  overview?: string | null;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  genres?: string[];

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  runtimeMinutes?: number | null;

  @IsOptional()
  @IsString()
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
  fileName!: string;

  @Transform(trimString)
  @IsString({ message: i18nValidationMessage('validation.isString') })
  @IsNotEmpty({ message: i18nValidationMessage('validation.isNotEmpty') })
  @MaxLength(160)
  batchTitle!: string;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @MaxLength(120)
  vendor?: string;

  @IsOptional()
  @IsDateString()
  purchasedAt?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  totalPrice?: number;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ConfirmImportRowDto)
  rows!: ConfirmImportRowDto[];
}
