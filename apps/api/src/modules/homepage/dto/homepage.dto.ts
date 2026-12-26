import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';

const trimString = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class UpsertExpertDto {
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  nameVi: string;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @MaxLength(120)
  nameEn?: string;

  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @MaxLength(160)
  roleVi: string;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @MaxLength(160)
  roleEn?: string;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @MaxLength(255)
  credentialVi?: string;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @MaxLength(255)
  credentialEn?: string;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  bioVi?: string;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  bioEn?: string;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @MaxLength(500)
  photoUrl?: string;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @MaxLength(255)
  photoPublicId?: string;
}

export class ReorderExpertsDto {
  @IsArray()
  @IsUUID('4', { each: true })
  ids: string[];
}

export class SetFeaturedProgramsDto {
  @IsArray()
  @ArrayMaxSize(3, { message: 'Chỉ được chọn tối đa 3 lộ trình' })
  @IsUUID('4', { each: true })
  programIds: string[];
}
