import { MigrationInterface, QueryRunner } from "typeorm";

export class  $npmConfigName1781093501115 implements MigrationInterface {
    name = ' $npmConfigName1781093501115'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "Plan_Exercises" DROP COLUMN "reps"`);
        await queryRunner.query(`ALTER TABLE "Plan_Exercises" ADD "reps" integer`);
        await queryRunner.query(`ALTER TABLE "Workout_Plans" ALTER COLUMN "price" TYPE numeric`);
        await queryRunner.query(`ALTER TABLE "Workout_Plans" ALTER COLUMN "ai_monitoring_fee" TYPE numeric`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "Workout_Plans" ALTER COLUMN "ai_monitoring_fee" TYPE numeric`);
        await queryRunner.query(`ALTER TABLE "Workout_Plans" ALTER COLUMN "price" TYPE numeric`);
        await queryRunner.query(`ALTER TABLE "Plan_Exercises" DROP COLUMN "reps"`);
        await queryRunner.query(`ALTER TABLE "Plan_Exercises" ADD "reps" character varying`);
    }

}
