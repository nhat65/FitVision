import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Xác thực khuôn mặt cho phiên AI:
 * - face_credentials: vector khuôn mặt đã mã hoá + trạng thái khoá.
 * - face_challenges: thử thách liveness dùng một lần.
 * - face_verification_logs: nhật ký kết quả, không chứa dữ liệu sinh trắc.
 * - face_verification_tokens: token ngắn hạn sau khi xác thực thành công.
 * - ai_session_leases: mỗi tài khoản chỉ có một phiên AI active.
 */
export class AddFaceVerification1799000000000 implements MigrationInterface {
  name = 'AddFaceVerification1799000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "face_credentials" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "user_id" uuid NOT NULL,
        "descriptor_encrypted" text NOT NULL,
        "model_version" character varying(64) NOT NULL,
        "consent_version" character varying(32) NOT NULL,
        "consent_at" TIMESTAMP NOT NULL,
        "failed_attempts" integer NOT NULL DEFAULT 0,
        "locked_until" TIMESTAMP,
        "last_verified_at" TIMESTAMP,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_face_credentials" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(
      `CREATE UNIQUE INDEX IF NOT EXISTS "IDX_face_credentials_user_id" ON "face_credentials" ("user_id")`,
    );

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "face_challenges" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "user_id" uuid NOT NULL,
        "token_hash" character varying(64) NOT NULL,
        "actions" character varying(64) NOT NULL,
        "expires_at" TIMESTAMP NOT NULL,
        "used_at" TIMESTAMP,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_face_challenges" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_face_challenges_user_id" ON "face_challenges" ("user_id")`,
    );

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "face_verification_logs" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "user_id" uuid NOT NULL,
        "action" character varying(20) NOT NULL,
        "success" boolean NOT NULL DEFAULT false,
        "reason" character varying(64),
        "match_distance" double precision,
        "device_id" character varying(100),
        "ip_address" character varying(64),
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_face_verification_logs" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_face_verification_logs_user_id" ON "face_verification_logs" ("user_id")`,
    );

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "face_verification_tokens" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "token_hash" character varying(64) NOT NULL,
        "user_id" uuid NOT NULL,
        "device_id" character varying(100) NOT NULL,
        "expires_at" TIMESTAMP NOT NULL,
        "used_at" TIMESTAMP,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_face_verification_tokens" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(
      `CREATE UNIQUE INDEX IF NOT EXISTS "IDX_face_verification_tokens_token_hash" ON "face_verification_tokens" ("token_hash")`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_face_verification_tokens_user_id" ON "face_verification_tokens" ("user_id")`,
    );

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "ai_session_leases" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "user_id" uuid NOT NULL,
        "device_id" character varying(100) NOT NULL,
        "device_label" character varying(150),
        "status" character varying(20) NOT NULL DEFAULT 'active',
        "started_at" TIMESTAMP NOT NULL,
        "last_heartbeat_at" TIMESTAMP NOT NULL,
        "ended_at" TIMESTAMP,
        "end_reason" character varying(50),
        "ip_address" character varying(64),
        "user_agent" character varying(300),
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_ai_session_leases" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_ai_session_leases_user_status" ON "ai_session_leases" ("user_id", "status")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "ai_session_leases"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "face_verification_tokens"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "face_verification_logs"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "face_challenges"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "face_credentials"`);
  }
}
