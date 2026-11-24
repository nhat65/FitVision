import { IsOptional, IsString, MinLength } from 'class-validator';

export class AdminResetPasswordDto {
  /** Bỏ trống để hệ thống sinh mật khẩu tạm. */
  @IsOptional()
  @IsString()
  @MinLength(6)
  password?: string;
}
