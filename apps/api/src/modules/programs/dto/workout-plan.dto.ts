import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsNumber,
  Min,
  IsOptional,
  IsPositive,
  IsString,
  ValidateNested,
} from 'class-validator';
import { FitnessLevel } from '@/common/enums';
import { PlanExerciseDto } from './plan-exercise.dto';

export class WorkoutPlanDto {
  @IsOptional()
  @IsString()
  id?: string;

  @IsString()
  @IsNotEmpty()
  name: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  goals?: string[];

  @IsInt()
  @Min(1)
  totalDays: number;

  @IsInt()
  @Min(1)
  durationWeeks: number;

  @IsOptional()
  @IsString()
  durationPerSession?: string;

  @IsOptional()
  @IsNumber()
  caloriesPerSession?: number;

  @IsEnum(FitnessLevel)
  difficulty: FitnessLevel;

  @IsIn([3, 4, 5, 6])
  sessionsPerWeek: 3 | 4 | 5 | 6;

  @IsOptional()
  @IsNumber()
  aiMonitoringFee?: number;

  @IsOptional()
  @IsNumber()
  @IsPositive()
  price?: number;

  @IsOptional()
  @IsBoolean()
  isPremium?: boolean;

  @IsOptional()
  @IsString()
  imageUrl?: string | null;

  @IsOptional()
  @IsString()
  imagePublicId?: string | null;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PlanExerciseDto)
  @IsNotEmpty({ message: 'There must be at least one exercise in program' })
  planExercises: PlanExerciseDto[];
}
