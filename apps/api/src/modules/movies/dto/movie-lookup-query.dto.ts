import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Max, Min } from 'class-validator';
import { i18nValidationMessage } from 'nestjs-i18n';

export class MovieLookupQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: i18nValidationMessage('validation.isInt') })
  @Min(1800, { message: i18nValidationMessage('validation.min') })
  @Max(9999, { message: i18nValidationMessage('validation.max') })
  year?: number;

  @IsOptional()
  @IsString({ message: i18nValidationMessage('validation.isString') })
  lang?: string;
}
