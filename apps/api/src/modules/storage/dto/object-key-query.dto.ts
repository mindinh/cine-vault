import { IsNotEmpty, IsString, Matches, MaxLength } from 'class-validator';

export class ObjectKeyQueryDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(256)
  @Matches(/^[a-zA-Z0-9][a-zA-Z0-9._/-]*$/, {
    message: 'key must be a safe relative object path.',
  })
  key!: string;
}
