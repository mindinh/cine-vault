import { Transform, Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { i18nValidationMessage } from 'nestjs-i18n';

const trimString = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class ListMoviesQueryDto {
  @Transform(trimString)
  @IsOptional()
  @IsString({ message: i18nValidationMessage('validation.isString') })
  @MaxLength(120, { message: i18nValidationMessage('validation.maxLength.default') })
  search?: string;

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

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: i18nValidationMessage('validation.isInt') })
  @Min(1800, { message: i18nValidationMessage('validation.min') })
  @Max(9999, { message: i18nValidationMessage('validation.max') })
  year?: number;

  @Transform(trimString)
  @IsOptional()
  @IsString({ message: i18nValidationMessage('validation.isString') })
  @MaxLength(64, { message: i18nValidationMessage('validation.maxLength.default') })
  genre?: string;

  @IsOptional()
  @IsIn(['true', 'false'])
  unenriched?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: i18nValidationMessage('validation.isInt') })
  @Min(1, { message: i18nValidationMessage('validation.min') })
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: i18nValidationMessage('validation.isInt') })
  @Min(1, { message: i18nValidationMessage('validation.min') })
  @Max(100, { message: i18nValidationMessage('validation.max') })
  limit?: number;

  @IsOptional()
  @IsString({ message: i18nValidationMessage('validation.isString') })
  lang?: string;
}
