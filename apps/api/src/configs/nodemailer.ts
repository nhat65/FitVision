import type { ConfigService } from '@nestjs/config';

/**
 * Cấu hình SMTP đọc tại thời điểm tạo transporter (sau khi ConfigModule đã nạp
 * .env). Không đọc process.env ở cấp module vì lúc đó .env chưa được load.
 */
export function createMailerConfig(configService: ConfigService) {
  const port = Number(configService.get<string>('SMTP_PORT') ?? 587);

  return {
    host: configService.get<string>('SMTP_HOST') ?? 'localhost',
    port,
    // 465 dùng TLS ngầm; 587/2525 dùng STARTTLS.
    secure: port === 465,
    auth: {
      user: configService.get<string>('EMAIL_USER') ?? '',
      pass: configService.get<string>('EMAIL_PASSWORD') ?? '',
    },
    // Không để request treo quá lâu khi cổng SMTP bị chặn (ví dụ Render free).
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
  };
}
