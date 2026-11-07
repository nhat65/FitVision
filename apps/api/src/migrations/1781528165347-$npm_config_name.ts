import { MigrationInterface, QueryRunner } from "typeorm";

export class  $npmConfigName1781528165347 implements MigrationInterface {
    name = ' $npmConfigName1781528165347'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TYPE "public"."ai_monitoring_subscriptions_status_enum" AS ENUM('active', 'expired', 'cancelled', 'pending')`);
        await queryRunner.query(`CREATE TABLE "ai_monitoring_subscriptions" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "account_id" uuid NOT NULL, "status" "public"."ai_monitoring_subscriptions_status_enum" NOT NULL DEFAULT 'pending', "amount" numeric(10,2) NOT NULL, "currency" character varying(50) NOT NULL, "paypalOrderId" character varying(100), "paypalCaptureId" character varying(100), "startDate" TIMESTAMP, "endDate" TIMESTAMP, "isActive" boolean NOT NULL DEFAULT true, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_8d1690eda18f46253097ac7ebf8" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "account" DROP COLUMN "ai_monitoring"`);
        await queryRunner.query(`ALTER TABLE "Workout_Plans" ALTER COLUMN "price" TYPE numeric`);
        await queryRunner.query(`ALTER TABLE "Workout_Plans" ALTER COLUMN "ai_monitoring_fee" TYPE numeric`);
        await queryRunner.query(`ALTER TABLE "ai_monitoring_subscriptions" ADD CONSTRAINT "FK_c99acebc52809c8fe8439f75f49" FOREIGN KEY ("account_id") REFERENCES "account"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "ai_monitoring_subscriptions" DROP CONSTRAINT "FK_c99acebc52809c8fe8439f75f49"`);
        await queryRunner.query(`ALTER TABLE "Workout_Plans" ALTER COLUMN "ai_monitoring_fee" TYPE numeric`);
        await queryRunner.query(`ALTER TABLE "Workout_Plans" ALTER COLUMN "price" TYPE numeric`);
        await queryRunner.query(`ALTER TABLE "account" ADD "ai_monitoring" boolean NOT NULL DEFAULT false`);
        await queryRunner.query(`DROP TABLE "ai_monitoring_subscriptions"`);
        await queryRunner.query(`DROP TYPE "public"."ai_monitoring_subscriptions_status_enum"`);
    }

}
