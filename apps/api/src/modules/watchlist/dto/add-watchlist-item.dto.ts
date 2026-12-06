import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';
import { i18nValidationMessage } from 'nestjs-i18n';

const trimString = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class AddWatchlistItemDto {
  @IsUUID('4', { message: i18nValidationMessage('validation.isString') })
  movieId!: string;

  @Transform(trimString)
  @IsOptional()
  @IsIn(['high', 'medium', 'low'])
  priority?: string;

  @Transform(trimString)
  @IsOptional()
  @IsString({ message: i18nValidationMessage('validation.isString') })
  @MaxLength(300, { message: i18nValidationMessage('validation.maxLength.default') })
  notes?: string;
}
