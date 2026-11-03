import { MigrationInterface, QueryRunner } from "typeorm";

export class  $npmConfigName1772352307693 implements MigrationInterface {
    name = ' $npmConfigName1772352307693'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "User_Progress" ADD "created_at" TIMESTAMP NOT NULL DEFAULT now()`);
        await queryRunner.query(`ALTER TABLE "User_Progress" ADD "created_by" character varying`);
        await queryRunner.query(`ALTER TABLE "User_Progress" ADD "updated_by" character varying`);
        await queryRunner.query(`ALTER TABLE "Users" ADD "avatar_url" character varying`);
        await queryRunner.query(`ALTER TABLE "Users" ADD "day_of_birth" date NOT NULL`);
        await queryRunner.query(`ALTER TABLE "Users" ADD "created_by" character varying`);
        await queryRunner.query(`ALTER TABLE "Users" ADD "updated_by" character varying`);
        await queryRunner.query(`ALTER TABLE "Exercises" ADD "created_at" TIMESTAMP NOT NULL DEFAULT now()`);
        await queryRunner.query(`ALTER TABLE "Exercises" ADD "updated_at" TIMESTAMP NOT NULL DEFAULT now()`);
        await queryRunner.query(`ALTER TABLE "Exercises" ADD "created_by" character varying`);
        await queryRunner.query(`ALTER TABLE "Exercises" ADD "updated_by" character varying`);
        await queryRunner.query(`ALTER TABLE "Plan_Exercises" ADD "created_at" TIMESTAMP NOT NULL DEFAULT now()`);
        await queryRunner.query(`ALTER TABLE "Plan_Exercises" ADD "updated_at" TIMESTAMP NOT NULL DEFAULT now()`);
        await queryRunner.query(`ALTER TABLE "Plan_Exercises" ADD "created_by" character varying`);
        await queryRunner.query(`ALTER TABLE "Plan_Exercises" ADD "updated_by" character varying`);
        await queryRunner.query(`ALTER TABLE "Workout_Plans" ADD "created_at" TIMESTAMP NOT NULL DEFAULT now()`);
        await queryRunner.query(`ALTER TABLE "Workout_Plans" ADD "updated_at" TIMESTAMP NOT NULL DEFAULT now()`);
        await queryRunner.query(`ALTER TABLE "Workout_Plans" ADD "created_by" character varying`);
        await queryRunner.query(`ALTER TABLE "Workout_Plans" ADD "updated_by" character varying`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "Workout_Plans" DROP COLUMN "updated_by"`);
        await queryRunner.query(`ALTER TABLE "Workout_Plans" DROP COLUMN "created_by"`);
        await queryRunner.query(`ALTER TABLE "Workout_Plans" DROP COLUMN "updated_at"`);
        await queryRunner.query(`ALTER TABLE "Workout_Plans" DROP COLUMN "created_at"`);
        await queryRunner.query(`ALTER TABLE "Plan_Exercises" DROP COLUMN "updated_by"`);
        await queryRunner.query(`ALTER TABLE "Plan_Exercises" DROP COLUMN "created_by"`);
        await queryRunner.query(`ALTER TABLE "Plan_Exercises" DROP COLUMN "updated_at"`);
        await queryRunner.query(`ALTER TABLE "Plan_Exercises" DROP COLUMN "created_at"`);
        await queryRunner.query(`ALTER TABLE "Exercises" DROP COLUMN "updated_by"`);
        await queryRunner.query(`ALTER TABLE "Exercises" DROP COLUMN "created_by"`);
        await queryRunner.query(`ALTER TABLE "Exercises" DROP COLUMN "updated_at"`);
        await queryRunner.query(`ALTER TABLE "Exercises" DROP COLUMN "created_at"`);
        await queryRunner.query(`ALTER TABLE "Users" DROP COLUMN "updated_by"`);
        await queryRunner.query(`ALTER TABLE "Users" DROP COLUMN "created_by"`);
        await queryRunner.query(`ALTER TABLE "Users" DROP COLUMN "day_of_birth"`);
        await queryRunner.query(`ALTER TABLE "Users" DROP COLUMN "avatar_url"`);
        await queryRunner.query(`ALTER TABLE "User_Progress" DROP COLUMN "updated_by"`);
        await queryRunner.query(`ALTER TABLE "User_Progress" DROP COLUMN "created_by"`);
        await queryRunner.query(`ALTER TABLE "User_Progress" DROP COLUMN "created_at"`);
    }

}
