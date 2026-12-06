import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';

const trimString = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class MatchBatchItemDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  rowNumber!: number;

  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  title!: string;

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
}

export class MatchBatchDto {
  @IsArray()
  @ArrayMaxSize(25)
  @ValidateNested({ each: true })
  @Type(() => MatchBatchItemDto)
  items!: MatchBatchItemDto[];
}
