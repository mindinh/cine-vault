import { Transform } from 'class-transformer';
import { IsInt, IsNotEmpty, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { i18nValidationMessage } from 'nestjs-i18n';

export class CreateMovieDto {
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsString({ message: i18nValidationMessage('validation.isString') })
  @IsNotEmpty({ message: i18nValidationMessage('validation.isNotEmpty') })
  title!: string;

  @IsOptional()
  @IsInt({ message: i18nValidationMessage('validation.isInt') })
  @Min(1800, { message: i18nValidationMessage('validation.min') })
  @Max(9999, { message: i18nValidationMessage('validation.max') })
  releaseYear?: number;

  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsOptional()
  @IsString({ message: i18nValidationMessage('validation.isString') })
  @MaxLength(32, { message: i18nValidationMessage('validation.maxLength.catalogNumber') })
  catalogNumber?: string;
}
