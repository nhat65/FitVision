import { MigrationInterface, QueryRunner } from "typeorm";

export class  $npmConfigName1781272925350 implements MigrationInterface {
    name = ' $npmConfigName1781272925350'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "User_Progress_Days" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "user_progress_id" uuid NOT NULL, "day_number" integer NOT NULL, "week_number" integer NOT NULL, "total_calories" integer DEFAULT '0', "total_time" integer DEFAULT '0', "completed_at" TIMESTAMP, "completed" boolean NOT NULL DEFAULT false, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "created_by" character varying, "updated_by" character varying, CONSTRAINT "PK_8893bb994799b9141ffdfff30c0" PRIMARY KEY ("id")); COMMENT ON COLUMN "User_Progress_Days"."total_time" IS 'Total workout time in minutes'`);
        await queryRunner.query(`ALTER TABLE "User_Progress" DROP COLUMN "completed_days"`);
        await queryRunner.query(`ALTER TABLE "Workout_Plans" ALTER COLUMN "price" TYPE numeric`);
        await queryRunner.query(`ALTER TABLE "Workout_Plans" ALTER COLUMN "ai_monitoring_fee" TYPE numeric`);
        await queryRunner.query(`ALTER TABLE "User_Progress_Days" ADD CONSTRAINT "FK_d84796cd5a206f7e632ea6c1b71" FOREIGN KEY ("user_progress_id") REFERENCES "User_Progress"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "User_Progress_Days" DROP CONSTRAINT "FK_d84796cd5a206f7e632ea6c1b71"`);
        await queryRunner.query(`ALTER TABLE "Workout_Plans" ALTER COLUMN "ai_monitoring_fee" TYPE numeric`);
        await queryRunner.query(`ALTER TABLE "Workout_Plans" ALTER COLUMN "price" TYPE numeric`);
        await queryRunner.query(`ALTER TABLE "User_Progress" ADD "completed_days" integer array NOT NULL DEFAULT '{}'`);
        await queryRunner.query(`DROP TABLE "User_Progress_Days"`);
    }

}
