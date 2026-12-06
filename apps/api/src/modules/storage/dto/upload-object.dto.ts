import { IsNotEmpty, IsOptional, IsString, Matches, MaxLength } from 'class-validator';

export class UploadObjectDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(256)
  @Matches(/^[a-zA-Z0-9][a-zA-Z0-9._/-]*$/, {
    message: 'key must be a safe relative object path.',
  })
  key!: string;

  @IsString()
  @IsNotEmpty()
  contentBase64!: string;

  @IsOptional()
  @IsString()
  @MaxLength(128)
  contentType?: string;
}
