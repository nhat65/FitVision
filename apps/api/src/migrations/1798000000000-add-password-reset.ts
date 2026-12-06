import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Quên mật khẩu: lưu hash token đặt lại, hạn dùng và mốc gửi gần nhất
 * (chống spam). Token thô chỉ tồn tại trong link gửi qua email.
 */
export class AddPasswordReset1798000000000 implements MigrationInterface {
  name = 'AddPasswordReset1798000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "accounts" ADD COLUMN IF NOT EXISTS "reset_password_token" varchar(100)`,
    );
    await queryRunner.query(
      `ALTER TABLE "accounts" ADD COLUMN IF NOT EXISTS "reset_password_expires_at" timestamp`,
    );
    await queryRunner.query(
      `ALTER TABLE "accounts" ADD COLUMN IF NOT EXISTS "reset_password_sent_at" timestamp`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "accounts" DROP COLUMN IF EXISTS "reset_password_sent_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "accounts" DROP COLUMN IF EXISTS "reset_password_expires_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "accounts" DROP COLUMN IF EXISTS "reset_password_token"`,
    );
  }
}
