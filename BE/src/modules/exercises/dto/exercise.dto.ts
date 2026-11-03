import {
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
} from 'class-validator';
import { FitnessLevel } from '@/common/enums';

export class ExerciseDto {
  @IsOptional()
  @IsString()
  id?: string;

  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  muscleGroup?: string;

  @IsEnum(FitnessLevel)
  difficulty: FitnessLevel;

  @IsOptional()
  @IsString()
  instructions?: string;

  @IsOptional()
  @IsString()
  videoUrl?: string;

  @IsOptional()
  @IsString()
  videoPublicId?: string;

  @IsOptional()
  @IsNumber()
  videoDuration?: number;
}
