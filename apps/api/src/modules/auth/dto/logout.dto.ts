import { IsOptional, IsString } from 'class-validator';

export class LogoutDto {
  /**
   * Refresh token cần thu hồi.
   * Optional vì vẫn hỗ trợ trường hợp token nằm trong cookie.
   */
  @IsOptional()
  @IsString()
  refreshToken?: string;
}
