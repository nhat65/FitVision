import { MigrationInterface, QueryRunner } from "typeorm";

export class  $npmConfigName1775814255617 implements MigrationInterface {
    name = ' $npmConfigName1775814255617'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "Workout_Plans" DROP COLUMN "goals"`);
        await queryRunner.query(`ALTER TABLE "Workout_Plans" ADD "goals" text array`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "Workout_Plans" DROP COLUMN "goals"`);
        await queryRunner.query(`ALTER TABLE "Workout_Plans" ADD "goals" character varying`);
    }

}
