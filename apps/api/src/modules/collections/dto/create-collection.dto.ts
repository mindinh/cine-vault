import { Transform } from 'class-transformer';
import { IsNotEmpty, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';
import { i18nValidationMessage } from 'nestjs-i18n';

const trimString = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class CreateCollectionDto {
  @Transform(trimString)
  @IsString({ message: i18nValidationMessage('validation.isString') })
  @IsNotEmpty({ message: i18nValidationMessage('validation.isNotEmpty') })
  @MaxLength(120, { message: i18nValidationMessage('validation.maxLength.default') })
  name!: string;

  @Transform(trimString)
  @IsOptional()
  @IsString({ message: i18nValidationMessage('validation.isString') })
  @MaxLength(400, { message: i18nValidationMessage('validation.maxLength.default') })
  description?: string;
}

export class AddCollectionMovieDto {
  @IsUUID('4', { message: i18nValidationMessage('validation.isString') })
  movieId!: string;
}
