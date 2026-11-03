import { MigrationInterface, QueryRunner } from "typeorm";

export class  $npmConfigName1778321886514 implements MigrationInterface {
    name = ' $npmConfigName1778321886514'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "Workout_Plans" DROP COLUMN "price"`);
        await queryRunner.query(`ALTER TABLE "Workout_Plans" ADD "price" numeric`);
        await queryRunner.query(`ALTER TABLE "Workout_Plans" DROP COLUMN "ai_monitoring_fee"`);
        await queryRunner.query(`ALTER TABLE "Workout_Plans" ADD "ai_monitoring_fee" numeric`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "Workout_Plans" DROP COLUMN "ai_monitoring_fee"`);
        await queryRunner.query(`ALTER TABLE "Workout_Plans" ADD "ai_monitoring_fee" integer`);
        await queryRunner.query(`ALTER TABLE "Workout_Plans" DROP COLUMN "price"`);
        await queryRunner.query(`ALTER TABLE "Workout_Plans" ADD "price" integer`);
    }

}
