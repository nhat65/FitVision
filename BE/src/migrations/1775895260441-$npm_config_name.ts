import { MigrationInterface, QueryRunner } from "typeorm";

export class  $npmConfigName1775895260441 implements MigrationInterface {
    name = ' $npmConfigName1775895260441'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "Workout_Plans" DROP COLUMN "ai_monitoring_fee"`);
        await queryRunner.query(`ALTER TABLE "Workout_Plans" ADD "ai_monitoring_fee" integer`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "Workout_Plans" DROP COLUMN "ai_monitoring_fee"`);
        await queryRunner.query(`ALTER TABLE "Workout_Plans" ADD "ai_monitoring_fee" boolean`);
    }

}
