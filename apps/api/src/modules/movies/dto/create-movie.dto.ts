import { Transform, Type } from 'class-transformer';
import {
  IsArray,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { i18nValidationMessage } from 'nestjs-i18n';

const trimString = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class CreateMovieDto {
  @Transform(trimString)
  @IsString({ message: i18nValidationMessage('validation.isString') })
  @IsNotEmpty({ message: i18nValidationMessage('validation.isNotEmpty') })
  title!: string;

  @Transform(trimString)
  @IsOptional()
  @IsString({ message: i18nValidationMessage('validation.isString') })
  @MaxLength(200, { message: i18nValidationMessage('validation.maxLength.default') })
  originalTitle?: string;

  @Transform(trimString)
  @IsOptional()
  @IsString({ message: i18nValidationMessage('validation.isString') })
  @MaxLength(200, { message: i18nValidationMessage('validation.maxLength.default') })
  vietnameseTitle?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: i18nValidationMessage('validation.isInt') })
  @Min(1800, { message: i18nValidationMessage('validation.min') })
  @Max(9999, { message: i18nValidationMessage('validation.max') })
  releaseYear?: number;

  @Transform(trimString)
  @IsOptional()
  @IsString({ message: i18nValidationMessage('validation.isString') })
  @MaxLength(2000, { message: i18nValidationMessage('validation.maxLength.default') })
  overview?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true, message: i18nValidationMessage('validation.isString') })
  genres?: string[];

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: i18nValidationMessage('validation.isInt') })
  @Min(1, { message: i18nValidationMessage('validation.min') })
  @Max(2000, { message: i18nValidationMessage('validation.max') })
  runtimeMinutes?: number;

  @Transform(trimString)
  @IsOptional()
  @IsString({ message: i18nValidationMessage('validation.isString') })
  @MaxLength(64, { message: i18nValidationMessage('validation.maxLength.default') })
  homeCode?: string;

  @Transform(trimString)
  @IsOptional()
  @IsString({ message: i18nValidationMessage('validation.isString') })
  @MaxLength(32, { message: i18nValidationMessage('validation.maxLength.catalogNumber') })
  catalogNumber?: string;

  @Transform(trimString)
  @IsOptional()
  @IsString({ message: i18nValidationMessage('validation.isString') })
  @MaxLength(64, { message: i18nValidationMessage('validation.maxLength.default') })
  format?: string;

  /** @deprecated Use `format` instead. */
  @Transform(trimString)
  @IsOptional()
  @IsString({ message: i18nValidationMessage('validation.isString') })
  @MaxLength(64, { message: i18nValidationMessage('validation.maxLength.default') })
  quality?: string;

  @Transform(trimString)
  @IsOptional()
  @IsString({ message: i18nValidationMessage('validation.isString') })
  @MaxLength(120, { message: i18nValidationMessage('validation.maxLength.default') })
  audioSpec?: string;

  @Transform(trimString)
  @IsOptional()
  @IsString({ message: i18nValidationMessage('validation.isString') })
  @MaxLength(64, { message: i18nValidationMessage('validation.maxLength.default') })
  edition?: string;

  @Transform(trimString)
  @IsOptional()
  @IsString({ message: i18nValidationMessage('validation.isString') })
  @MaxLength(300, { message: i18nValidationMessage('validation.maxLength.default') })
  rawTitle?: string;

  @IsOptional()
  @IsUUID('4', { message: i18nValidationMessage('validation.isString') })
  purchaseBatchId?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: i18nValidationMessage('validation.isInt') })
  @Min(0, { message: i18nValidationMessage('validation.min') })
  price?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: i18nValidationMessage('validation.isInt') })
  @Min(0, { message: i18nValidationMessage('validation.min') })
  fileSizeMb?: number;

  @Transform(trimString)
  @IsOptional()
  @IsString({ message: i18nValidationMessage('validation.isString') })
  @MaxLength(500, { message: i18nValidationMessage('validation.maxLength.default') })
  notes?: string;
}
