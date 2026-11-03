import { MigrationInterface, QueryRunner } from "typeorm";

export class  $npmConfigName1775210454566 implements MigrationInterface {
    name = ' $npmConfigName1775210454566'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "account" RENAME COLUMN "username" TO "email"`);
        await queryRunner.query(`CREATE TYPE "public"."Users_fitness_level_enum" AS ENUM('beginner', 'intermediate', 'advanced')`);
        await queryRunner.query(`ALTER TABLE "Users" ADD "fitness_level" "public"."Users_fitness_level_enum"`);
        await queryRunner.query(`CREATE TYPE "public"."Users_fitness_goal_enum" AS ENUM('weight-loss', 'muscle-gain', 'endurance', 'flexibility')`);
        await queryRunner.query(`ALTER TABLE "Users" ADD "fitness_goal" "public"."Users_fitness_goal_enum"`);
        await queryRunner.query(`ALTER TABLE "Workout_Plans" ADD "is_premium" boolean`);
        await queryRunner.query(`ALTER TABLE "Workout_Plans" ADD "price" integer`);
        await queryRunner.query(`ALTER TABLE "Workout_Plans" ADD "ai_monitoring" boolean`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "Workout_Plans" DROP COLUMN "ai_monitoring"`);
        await queryRunner.query(`ALTER TABLE "Workout_Plans" DROP COLUMN "price"`);
        await queryRunner.query(`ALTER TABLE "Workout_Plans" DROP COLUMN "is_premium"`);
        await queryRunner.query(`ALTER TABLE "Users" DROP COLUMN "fitness_goal"`);
        await queryRunner.query(`DROP TYPE "public"."Users_fitness_goal_enum"`);
        await queryRunner.query(`ALTER TABLE "Users" DROP COLUMN "fitness_level"`);
        await queryRunner.query(`DROP TYPE "public"."Users_fitness_level_enum"`);
        await queryRunner.query(`ALTER TABLE "account" RENAME COLUMN "email" TO "username"`);
    }

}
