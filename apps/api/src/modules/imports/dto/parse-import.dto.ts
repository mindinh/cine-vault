import type { ImportMapping, ImportPresetConfig } from '@cine-vault/shared';
import { Transform, Type } from 'class-transformer';
import {
  IsInt,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { i18nValidationMessage } from 'nestjs-i18n';

const trimString = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class ParseImportDto {
  @Transform(trimString)
  @IsString({ message: i18nValidationMessage('validation.isString') })
  @IsNotEmpty({ message: i18nValidationMessage('validation.isNotEmpty') })
  @MaxLength(200, { message: i18nValidationMessage('validation.maxLength.default') })
  fileName!: string;

  @IsString({ message: i18nValidationMessage('validation.isString') })
  @IsNotEmpty({ message: i18nValidationMessage('validation.isNotEmpty') })
  fileBase64!: string;

  @Transform(trimString)
  @IsOptional()
  @IsString({ message: i18nValidationMessage('validation.isString') })
  @MaxLength(120)
  sheetName?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: i18nValidationMessage('validation.isInt') })
  @Min(1)
  @Max(50)
  headerRow?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: i18nValidationMessage('validation.isInt') })
  @Min(1)
  @Max(5000)
  sampleLimit?: number;

  @IsOptional()
  @IsObject()
  mapping?: ImportMapping;

  @IsOptional()
  @IsObject()
  pipelineConfig?: Partial<ImportPresetConfig>;
}
