import { IsBoolean, IsOptional, IsString, MaxLength } from 'class-validator';

export class LockAccountDto {
  @IsBoolean()
  locked: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  reason?: string;
}
