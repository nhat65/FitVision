import { IsInt, IsOptional, Min } from 'class-validator';

export class CompleteSessionDto {
  @IsInt()
  @Min(1)
  dayNumber: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  totalCalories?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  totalTimeSeconds?: number;
}
