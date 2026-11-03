import { MigrationInterface, QueryRunner } from "typeorm";

export class  $npmConfigName1775893164565 implements MigrationInterface {
    name = ' $npmConfigName1775893164565'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "Workout_Plans" DROP COLUMN "duration_session"`);
        await queryRunner.query(`ALTER TABLE "Workout_Plans" DROP COLUMN "calories_session"`);
        await queryRunner.query(`ALTER TABLE "Workout_Plans" DROP COLUMN "level"`);
        await queryRunner.query(`DROP TYPE "public"."Workout_Plans_level_enum"`);
        await queryRunner.query(`ALTER TABLE "Workout_Plans" DROP COLUMN "ai_monitoring"`);
        await queryRunner.query(`ALTER TABLE "Workout_Plans" ADD "totalDays" integer`);
        await queryRunner.query(`ALTER TABLE "Workout_Plans" ADD "duration_per_session" integer`);
        await queryRunner.query(`ALTER TABLE "Workout_Plans" ADD "calories_per_session" integer`);
        await queryRunner.query(`ALTER TABLE "Workout_Plans" ADD "ai_monitoring_fee" boolean`);
        await queryRunner.query(`CREATE TYPE "public"."Workout_Plans_difficulty_enum" AS ENUM('beginner', 'intermediate', 'advanced')`);
        await queryRunner.query(`ALTER TABLE "Workout_Plans" ADD "difficulty" "public"."Workout_Plans_difficulty_enum" NOT NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "Workout_Plans" DROP COLUMN "difficulty"`);
        await queryRunner.query(`DROP TYPE "public"."Workout_Plans_difficulty_enum"`);
        await queryRunner.query(`ALTER TABLE "Workout_Plans" DROP COLUMN "ai_monitoring_fee"`);
        await queryRunner.query(`ALTER TABLE "Workout_Plans" DROP COLUMN "calories_per_session"`);
        await queryRunner.query(`ALTER TABLE "Workout_Plans" DROP COLUMN "duration_per_session"`);
        await queryRunner.query(`ALTER TABLE "Workout_Plans" DROP COLUMN "totalDays"`);
        await queryRunner.query(`ALTER TABLE "Workout_Plans" ADD "ai_monitoring" boolean`);
        await queryRunner.query(`CREATE TYPE "public"."Workout_Plans_level_enum" AS ENUM('beginner', 'intermediate', 'advanced')`);
        await queryRunner.query(`ALTER TABLE "Workout_Plans" ADD "level" "public"."Workout_Plans_level_enum" NOT NULL`);
        await queryRunner.query(`ALTER TABLE "Workout_Plans" ADD "calories_session" integer`);
        await queryRunner.query(`ALTER TABLE "Workout_Plans" ADD "duration_session" integer`);
    }

}
