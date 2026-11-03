import { MigrationInterface, QueryRunner } from "typeorm";

export class  $npmConfigName1781009429180 implements MigrationInterface {
    name = ' $npmConfigName1781009429180'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "User_Progress" DROP COLUMN "completed_days"`);
        await queryRunner.query(`ALTER TABLE "User_Progress" ADD "completed_days" integer array NOT NULL DEFAULT '{}'`);
        await queryRunner.query(`ALTER TABLE "Workout_Plans" ALTER COLUMN "price" TYPE numeric`);
        await queryRunner.query(`ALTER TABLE "Workout_Plans" ALTER COLUMN "ai_monitoring_fee" TYPE numeric`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "Workout_Plans" ALTER COLUMN "ai_monitoring_fee" TYPE numeric`);
        await queryRunner.query(`ALTER TABLE "Workout_Plans" ALTER COLUMN "price" TYPE numeric`);
        await queryRunner.query(`ALTER TABLE "User_Progress" DROP COLUMN "completed_days"`);
        await queryRunner.query(`ALTER TABLE "User_Progress" ADD "completed_days" integer NOT NULL`);
    }

}
