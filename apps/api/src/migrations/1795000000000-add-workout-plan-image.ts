import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Ảnh bìa cho chương trình tập (lưu trên Cloudinary như video của exercise).
 */
export class AddWorkoutPlanImage1795000000000 implements MigrationInterface {
  name = 'AddWorkoutPlanImage1795000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "workout_plans" ADD COLUMN IF NOT EXISTS "image_url" varchar`,
    );
    await queryRunner.query(
      `ALTER TABLE "workout_plans" ADD COLUMN IF NOT EXISTS "image_public_id" varchar`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "workout_plans" DROP COLUMN IF EXISTS "image_public_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "workout_plans" DROP COLUMN IF EXISTS "image_url"`,
    );
  }
}
