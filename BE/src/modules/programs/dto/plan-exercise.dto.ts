import {
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';
import { DayOfWeek } from '@/common/enums';

export class PlanExerciseDto {
  @IsOptional()
  @IsString()
  id?: string;

  @IsString()
  @IsNotEmpty()
  exerciseId: string;

  @IsEnum(DayOfWeek)
  dayOfWeek: DayOfWeek;

  @IsInt()
  @Min(1)
  order: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  sets?: number;

  @IsOptional()
  @IsString()
  reps?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  restTime?: number;
}
