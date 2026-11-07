import { MigrationInterface, QueryRunner } from "typeorm";

export class  $npmConfigName1778556631401 implements MigrationInterface {
    name = ' $npmConfigName1778556631401'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "User_Enrollment" DROP COLUMN "started_at"`);
        await queryRunner.query(`ALTER TABLE "User_Enrollment" DROP COLUMN "progress_percentage"`);
        await queryRunner.query(`ALTER TABLE "Workout_Plans" ALTER COLUMN "price" TYPE numeric`);
        await queryRunner.query(`ALTER TABLE "Workout_Plans" ALTER COLUMN "ai_monitoring_fee" TYPE numeric`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "Workout_Plans" ALTER COLUMN "ai_monitoring_fee" TYPE numeric`);
        await queryRunner.query(`ALTER TABLE "Workout_Plans" ALTER COLUMN "price" TYPE numeric`);
        await queryRunner.query(`ALTER TABLE "User_Enrollment" ADD "progress_percentage" numeric(5,2) NOT NULL DEFAULT '0'`);
        await queryRunner.query(`ALTER TABLE "User_Enrollment" ADD "started_at" TIMESTAMP`);
    }

}
