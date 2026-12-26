import { IsIn, IsOptional } from 'class-validator';

export class ImageSignatureDto {
  @IsOptional()
  @IsIn(['programs', 'exercises', 'workouts', 'user', 'experts'])
  folder?: string;
}
