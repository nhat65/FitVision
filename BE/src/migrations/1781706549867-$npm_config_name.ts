import { MigrationInterface, QueryRunner } from "typeorm";

export class  $npmConfigName1781706549867 implements MigrationInterface {
    name = ' $npmConfigName1781706549867'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TYPE "public"."payments_paymenttype_enum" AS ENUM('ai_monitoring', 'course', 'subscription', 'other')`);
        await queryRunner.query(`CREATE TYPE "public"."payments_paymentmethod_enum" AS ENUM('paypal', 'stripe', 'credit_card', 'other')`);
        await queryRunner.query(`CREATE TYPE "public"."payments_status_enum" AS ENUM('pending', 'completed', 'failed', 'cancelled', 'refunded')`);
        await queryRunner.query(`CREATE TABLE "payments" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "account_id" uuid NOT NULL, "paymentType" "public"."payments_paymenttype_enum" NOT NULL DEFAULT 'other', "paymentMethod" "public"."payments_paymentmethod_enum" NOT NULL DEFAULT 'paypal', "status" "public"."payments_status_enum" NOT NULL DEFAULT 'pending', "amount" numeric(10,2) NOT NULL, "currency" character varying(50) NOT NULL, "description" character varying(255), "paypalOrderId" character varying(100), "paypalCaptureId" character varying(100), "relatedId" uuid, "metadata" json, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_197ab7af18c93fbb0c9b28b4a59" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "ai_monitoring_subscriptions" DROP COLUMN "amount"`);
        await queryRunner.query(`ALTER TABLE "ai_monitoring_subscriptions" DROP COLUMN "currency"`);
        await queryRunner.query(`ALTER TABLE "ai_monitoring_subscriptions" DROP COLUMN "paypalOrderId"`);
        await queryRunner.query(`ALTER TABLE "ai_monitoring_subscriptions" DROP COLUMN "paypalCaptureId"`);
        await queryRunner.query(`ALTER TABLE "ai_monitoring_subscriptions" ADD "payment_id" uuid`);
        await queryRunner.query(`ALTER TABLE "Workout_Plans" ALTER COLUMN "price" TYPE numeric`);
        await queryRunner.query(`ALTER TABLE "Workout_Plans" ALTER COLUMN "ai_monitoring_fee" TYPE numeric`);
        await queryRunner.query(`ALTER TABLE "payments" ADD CONSTRAINT "FK_d1d6bb7488342d051d20e48ae1f" FOREIGN KEY ("account_id") REFERENCES "account"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "ai_monitoring_subscriptions" ADD CONSTRAINT "FK_9404bfc0fa8319971a76d6393ed" FOREIGN KEY ("payment_id") REFERENCES "payments"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "ai_monitoring_subscriptions" DROP CONSTRAINT "FK_9404bfc0fa8319971a76d6393ed"`);
        await queryRunner.query(`ALTER TABLE "payments" DROP CONSTRAINT "FK_d1d6bb7488342d051d20e48ae1f"`);
        await queryRunner.query(`ALTER TABLE "Workout_Plans" ALTER COLUMN "ai_monitoring_fee" TYPE numeric`);
        await queryRunner.query(`ALTER TABLE "Workout_Plans" ALTER COLUMN "price" TYPE numeric`);
        await queryRunner.query(`ALTER TABLE "ai_monitoring_subscriptions" DROP COLUMN "payment_id"`);
        await queryRunner.query(`ALTER TABLE "ai_monitoring_subscriptions" ADD "paypalCaptureId" character varying(100)`);
        await queryRunner.query(`ALTER TABLE "ai_monitoring_subscriptions" ADD "paypalOrderId" character varying(100)`);
        await queryRunner.query(`ALTER TABLE "ai_monitoring_subscriptions" ADD "currency" character varying(50) NOT NULL`);
        await queryRunner.query(`ALTER TABLE "ai_monitoring_subscriptions" ADD "amount" numeric(10,2) NOT NULL`);
        await queryRunner.query(`DROP TABLE "payments"`);
        await queryRunner.query(`DROP TYPE "public"."payments_status_enum"`);
        await queryRunner.query(`DROP TYPE "public"."payments_paymentmethod_enum"`);
        await queryRunner.query(`DROP TYPE "public"."payments_paymenttype_enum"`);
    }

}
