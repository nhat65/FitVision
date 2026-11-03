import { MigrationInterface, QueryRunner } from "typeorm";

export class  $npmConfigName1772264500871 implements MigrationInterface {
    name = ' $npmConfigName1772264500871'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "User_Progress" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "user_id" uuid NOT NULL, "plan_id" uuid NOT NULL, "start_date" character varying NOT NULL, "current_week" integer NOT NULL, "completed" boolean NOT NULL, "notes" character varying, "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_ff0816f8f7904cb9406aa19780f" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "Users" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "full_name" character varying NOT NULL, "email" character varying NOT NULL, "password" character varying NOT NULL, "weight" integer NOT NULL, "height" integer NOT NULL, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_16d4f7d636df336db11d87413e3" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TYPE "public"."Exercises_difficulty_enum" AS ENUM('beginner', 'intermediate', 'advanced')`);
        await queryRunner.query(`CREATE TABLE "Exercises" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying NOT NULL, "description" character varying, "muscleGroup" character varying, "difficulty" "public"."Exercises_difficulty_enum", "Instructions" character varying, "video_demo_url" character varying, CONSTRAINT "PK_7b28dfc82f303b00ee1d6994333" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TYPE "public"."Plan_Exercises_dayofweek_enum" AS ENUM('Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday')`);
        await queryRunner.query(`CREATE TABLE "Plan_Exercises" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "plan_id" uuid NOT NULL, "exercise_id" uuid NOT NULL, "dayOfWeek" "public"."Plan_Exercises_dayofweek_enum" NOT NULL, "order" integer NOT NULL, "sets" integer, "reps" character varying, "rest_time" integer, CONSTRAINT "PK_bba0d81debda7a038595d718bdf" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TYPE "public"."Workout_Plans_level_enum" AS ENUM('beginner', 'intermediate', 'advanced')`);
        await queryRunner.query(`CREATE TABLE "Workout_Plans" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying NOT NULL, "description" character varying, "goals" character varying, "duration_weeks" integer NOT NULL, "duration_session" integer, "calories_session" integer, "level" "public"."Workout_Plans_level_enum" NOT NULL, "creator_id" uuid NOT NULL, CONSTRAINT "PK_1ab4644565d0b694775820ccb9a" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "User_Progress" ADD CONSTRAINT "FK_39045627220c6b43a269bed7158" FOREIGN KEY ("user_id") REFERENCES "Users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "User_Progress" ADD CONSTRAINT "FK_d9297fc8a0ae1c9d44fb52c8784" FOREIGN KEY ("plan_id") REFERENCES "Workout_Plans"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "Plan_Exercises" ADD CONSTRAINT "FK_2145e94394bf3e7b1e0bddcb513" FOREIGN KEY ("plan_id") REFERENCES "Workout_Plans"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "Plan_Exercises" ADD CONSTRAINT "FK_2c1b7b238a897b6c480f6181548" FOREIGN KEY ("exercise_id") REFERENCES "Exercises"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "Workout_Plans" ADD CONSTRAINT "FK_75c7646bedf25e20a3c16c16299" FOREIGN KEY ("creator_id") REFERENCES "Users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "Workout_Plans" DROP CONSTRAINT "FK_75c7646bedf25e20a3c16c16299"`);
        await queryRunner.query(`ALTER TABLE "Plan_Exercises" DROP CONSTRAINT "FK_2c1b7b238a897b6c480f6181548"`);
        await queryRunner.query(`ALTER TABLE "Plan_Exercises" DROP CONSTRAINT "FK_2145e94394bf3e7b1e0bddcb513"`);
        await queryRunner.query(`ALTER TABLE "User_Progress" DROP CONSTRAINT "FK_d9297fc8a0ae1c9d44fb52c8784"`);
        await queryRunner.query(`ALTER TABLE "User_Progress" DROP CONSTRAINT "FK_39045627220c6b43a269bed7158"`);
        await queryRunner.query(`DROP TABLE "Workout_Plans"`);
        await queryRunner.query(`DROP TYPE "public"."Workout_Plans_level_enum"`);
        await queryRunner.query(`DROP TABLE "Plan_Exercises"`);
        await queryRunner.query(`DROP TYPE "public"."Plan_Exercises_dayofweek_enum"`);
        await queryRunner.query(`DROP TABLE "Exercises"`);
        await queryRunner.query(`DROP TYPE "public"."Exercises_difficulty_enum"`);
        await queryRunner.query(`DROP TABLE "Users"`);
        await queryRunner.query(`DROP TABLE "User_Progress"`);
    }

}
