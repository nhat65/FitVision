import { MigrationInterface, QueryRunner } from "typeorm";

export class  $npmConfigName1778419925487 implements MigrationInterface {
    name = ' $npmConfigName1778419925487'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TYPE "public"."User_Enrollment_status_enum" AS ENUM('active', 'completed', 'dropped', 'paused')`);
        await queryRunner.query(`CREATE TABLE "User_Enrollment" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "user_id" uuid NOT NULL, "plan_id" uuid NOT NULL, "status" "public"."User_Enrollment_status_enum" NOT NULL DEFAULT 'active', "enrolled_at" TIMESTAMP NOT NULL, "started_at" TIMESTAMP, "completed_at" TIMESTAMP, "progress_percentage" numeric(5,2) NOT NULL DEFAULT '0', "notes" character varying, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "created_by" character varying, "updated_by" character varying, CONSTRAINT "PK_2bef261f66d9a462b5b59493233" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "Workout_Plans" ALTER COLUMN "price" TYPE numeric`);
        await queryRunner.query(`ALTER TABLE "Workout_Plans" ALTER COLUMN "ai_monitoring_fee" TYPE numeric`);
        await queryRunner.query(`ALTER TABLE "User_Enrollment" ADD CONSTRAINT "FK_32250fa4495c9e0b908192ea600" FOREIGN KEY ("user_id") REFERENCES "Users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "User_Enrollment" ADD CONSTRAINT "FK_8296c630ac52143761422313afe" FOREIGN KEY ("plan_id") REFERENCES "Workout_Plans"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "User_Enrollment" DROP CONSTRAINT "FK_8296c630ac52143761422313afe"`);
        await queryRunner.query(`ALTER TABLE "User_Enrollment" DROP CONSTRAINT "FK_32250fa4495c9e0b908192ea600"`);
        await queryRunner.query(`ALTER TABLE "Workout_Plans" ALTER COLUMN "ai_monitoring_fee" TYPE numeric`);
        await queryRunner.query(`ALTER TABLE "Workout_Plans" ALTER COLUMN "price" TYPE numeric`);
        await queryRunner.query(`DROP TABLE "User_Enrollment"`);
        await queryRunner.query(`DROP TYPE "public"."User_Enrollment_status_enum"`);
    }

}
