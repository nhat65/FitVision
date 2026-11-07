import { IsOptional, IsString, IsUUID } from 'class-validator';

export class CreateEnrollmentDto {
  @IsUUID()
  planId: string;

  @IsOptional()
  @IsString()
  notes?: string;
}
