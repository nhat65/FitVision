import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Xác thực email khi đăng ký: lưu mã 6 số (đã hash), hạn dùng, số lần nhập sai
 * và mốc gửi gần nhất để chống spam. Tài khoản cũ được đánh dấu đã xác thực
 * để không bị khoá đăng nhập sau khi triển khai.
 */
export class AddEmailVerification1797000000000 implements MigrationInterface {
  name = 'AddEmailVerification1797000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "accounts" ADD COLUMN IF NOT EXISTS "email_verified_at" timestamp`,
    );
    await queryRunner.query(
      `ALTER TABLE "accounts" ADD COLUMN IF NOT EXISTS "email_verification_code" varchar(100)`,
    );
    await queryRunner.query(
      `ALTER TABLE "accounts" ADD COLUMN IF NOT EXISTS "email_verification_expires_at" timestamp`,
    );
    await queryRunner.query(
      `ALTER TABLE "accounts" ADD COLUMN IF NOT EXISTS "email_verification_sent_at" timestamp`,
    );
    await queryRunner.query(
      `ALTER TABLE "accounts" ADD COLUMN IF NOT EXISTS "email_verification_attempts" integer NOT NULL DEFAULT 0`,
    );

    // Tài khoản đã tồn tại trước tính năng này coi như đã xác thực.
    await queryRunner.query(
      `UPDATE "accounts" SET "email_verified_at" = "created_at" WHERE "email_verified_at" IS NULL`,
    );

    // Đăng ký dựa vào email duy nhất; chặn trùng cả khi khác hoa/thường.
    await queryRunner.query(
      `CREATE UNIQUE INDEX IF NOT EXISTS "UQ_accounts_email_lower" ON "accounts" (lower("email"))`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "UQ_accounts_email_lower"`);
    await queryRunner.query(
      `ALTER TABLE "accounts" DROP COLUMN IF EXISTS "email_verification_attempts"`,
    );
    await queryRunner.query(
      `ALTER TABLE "accounts" DROP COLUMN IF EXISTS "email_verification_sent_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "accounts" DROP COLUMN IF EXISTS "email_verification_expires_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "accounts" DROP COLUMN IF EXISTS "email_verification_code"`,
    );
    await queryRunner.query(
      `ALTER TABLE "accounts" DROP COLUMN IF EXISTS "email_verified_at"`,
    );
  }
}
