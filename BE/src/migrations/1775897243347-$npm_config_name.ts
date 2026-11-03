import { MigrationInterface, QueryRunner } from "typeorm";

export class  $npmConfigName1775897243347 implements MigrationInterface {
    name = ' $npmConfigName1775897243347'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "Workout_Plans" DROP COLUMN "duration_per_session"`);
        await queryRunner.query(`ALTER TABLE "Workout_Plans" ADD "duration_per_session" character varying`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "Workout_Plans" DROP COLUMN "duration_per_session"`);
        await queryRunner.query(`ALTER TABLE "Workout_Plans" ADD "duration_per_session" integer`);
    }

}
