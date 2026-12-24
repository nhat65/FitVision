import { IsOptional, IsString, Length, MaxLength } from 'class-validator';

export class StartLeaseDto {
  @IsString()
  @Length(16, 128)
  verificationToken: string;

  @IsString()
  @Length(8, 100)
  deviceId: string;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  deviceLabel?: string;
}

export class EndLeaseDto {
  @IsString()
  @Length(8, 100)
  deviceId: string;
}
