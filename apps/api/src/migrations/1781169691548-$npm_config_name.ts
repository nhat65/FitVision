import { MigrationInterface, QueryRunner } from "typeorm";

export class  $npmConfigName1781169691548 implements MigrationInterface {
    name = ' $npmConfigName1781169691548'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "account" ADD "ai_monitoring" boolean NOT NULL DEFAULT false`);
        await queryRunner.query(`ALTER TABLE "Workout_Plans" ALTER COLUMN "price" TYPE numeric`);
        await queryRunner.query(`ALTER TABLE "Workout_Plans" ALTER COLUMN "ai_monitoring_fee" TYPE numeric`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "Workout_Plans" ALTER COLUMN "ai_monitoring_fee" TYPE numeric`);
        await queryRunner.query(`ALTER TABLE "Workout_Plans" ALTER COLUMN "price" TYPE numeric`);
        await queryRunner.query(`ALTER TABLE "account" DROP COLUMN "ai_monitoring"`);
    }

}
