import { MigrationInterface, QueryRunner } from "typeorm";

export class  $npmConfigName1789378834655 implements MigrationInterface {
    name = ' $npmConfigName1789378834655'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "Exercises" DROP COLUMN "video_demo_url"`);
        await queryRunner.query(`ALTER TABLE "Exercises" ADD "videoUrl" character varying`);
        await queryRunner.query(`ALTER TABLE "Exercises" ADD "videoPublicId" character varying`);
        await queryRunner.query(`ALTER TABLE "Exercises" ADD "videoDuration" double precision`);
        await queryRunner.query(`ALTER TABLE "Workout_Plans" ALTER COLUMN "price" TYPE numeric`);
        await queryRunner.query(`ALTER TABLE "Workout_Plans" ALTER COLUMN "ai_monitoring_fee" TYPE numeric`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "Workout_Plans" ALTER COLUMN "ai_monitoring_fee" TYPE numeric`);
        await queryRunner.query(`ALTER TABLE "Workout_Plans" ALTER COLUMN "price" TYPE numeric`);
        await queryRunner.query(`ALTER TABLE "Exercises" DROP COLUMN "videoDuration"`);
        await queryRunner.query(`ALTER TABLE "Exercises" DROP COLUMN "videoPublicId"`);
        await queryRunner.query(`ALTER TABLE "Exercises" DROP COLUMN "videoUrl"`);
        await queryRunner.query(`ALTER TABLE "Exercises" ADD "video_demo_url" character varying`);
    }

}
