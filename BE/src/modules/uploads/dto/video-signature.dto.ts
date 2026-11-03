import { IsIn, IsOptional } from 'class-validator';

export class VideoSignatureDto {
  @IsOptional()
  @IsIn(['videos', 'exercises', 'workouts'])
  folder?: string;
}
