import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Length,
} from 'class-validator';

export const FACE_ACTIONS = ['blink', 'turn_left', 'turn_right'] as const;

export class FaceDescriptorDto {
  @IsArray()
  @ArrayMinSize(128)
  @ArrayMaxSize(128)
  @IsNumber({}, { each: true })
  @Type(() => Number)
  descriptor: number[];

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(FACE_ACTIONS.length)
  @IsIn(FACE_ACTIONS, { each: true })
  performedActions: string[];
}

export class EnrollFaceDto extends FaceDescriptorDto {
  @IsUUID()
  challengeId: string;

  @IsString()
  @Length(16, 128)
  challengeToken: string;

  @IsBoolean()
  consentAccepted: boolean;

  @IsString()
  @Length(1, 32)
  consentVersion: string;

  /** Bắt buộc khi đăng ký lại (đổi khuôn mặt) để xác nhận chủ tài khoản. */
  @IsOptional()
  @IsString()
  currentPassword?: string;

  /** Khi đăng ký ngay trong bước bắt đầu phiên AI, trả kèm token xác thực. */
  @IsOptional()
  @IsString()
  @Length(8, 100)
  deviceId?: string;
}

export class VerifyFaceDto extends FaceDescriptorDto {
  @IsUUID()
  challengeId: string;

  @IsString()
  @Length(16, 128)
  challengeToken: string;

  @IsString()
  @Length(8, 100)
  deviceId: string;
}

export class DeleteFaceDto {
  @IsString()
  currentPassword: string;
}
