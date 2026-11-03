import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Chuẩn hoá schema FitVision:
 * - Bảng/cột về snake_case số nhiều.
 * - Gộp `User_Enrollment` + `User_Progress` thành `enrollments`.
 * - Đổi `User_Progress_Days` thành `enrollment_sessions`.
 * - Đổi `Users` thành `user_profiles`, `account` thành `accounts`.
 * - Bỏ các cột trùng lặp (`completed`, `creator_id`) và bảng `videos`.
 */
export class RestructureSchema1794000000000 implements MigrationInterface {
  name = 'RestructureSchema1794000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    /* ------------------------------ 1. Enum types ----------------------------- */
    await queryRunner.query(
      `ALTER TYPE "account_role_enum" RENAME TO "accounts_role_enum"`,
    );
    await queryRunner.query(
      `ALTER TYPE "Users_fitness_level_enum" RENAME TO "user_profiles_fitness_level_enum"`,
    );
    await queryRunner.query(
      `ALTER TYPE "Users_fitness_goal_enum" RENAME TO "user_profiles_fitness_goal_enum"`,
    );
    await queryRunner.query(
      `ALTER TYPE "Exercises_difficulty_enum" RENAME TO "exercises_difficulty_enum"`,
    );
    await queryRunner.query(
      `ALTER TYPE "Workout_Plans_difficulty_enum" RENAME TO "workout_plans_difficulty_enum"`,
    );
    await queryRunner.query(
      `ALTER TYPE "Plan_Exercises_dayofweek_enum" RENAME TO "plan_exercises_day_of_week_enum"`,
    );
    await queryRunner.query(
      `ALTER TYPE "User_Enrollment_status_enum" RENAME TO "enrollments_status_enum"`,
    );
    await queryRunner.query(
      `ALTER TYPE "ai_monitoring_subscriptions_status_enum" RENAME TO "subscriptions_status_enum"`,
    );
    await queryRunner.query(
      `ALTER TYPE "payments_paymenttype_enum" RENAME TO "payments_payment_type_enum"`,
    );
    await queryRunner.query(
      `ALTER TYPE "payments_paymentmethod_enum" RENAME TO "payments_payment_method_enum"`,
    );

    /* ----------------------------- 2. Table names ----------------------------- */
    await queryRunner.query(`ALTER TABLE "account" RENAME TO "accounts"`);
    await queryRunner.query(`ALTER TABLE "Users" RENAME TO "user_profiles"`);
    await queryRunner.query(
      `ALTER TABLE "refresh_token" RENAME TO "refresh_tokens"`,
    );
    await queryRunner.query(`ALTER TABLE "Exercises" RENAME TO "exercises"`);
    await queryRunner.query(
      `ALTER TABLE "Workout_Plans" RENAME TO "workout_plans"`,
    );
    await queryRunner.query(
      `ALTER TABLE "Plan_Exercises" RENAME TO "plan_exercises"`,
    );
    await queryRunner.query(
      `ALTER TABLE "User_Progress" RENAME TO "enrollments"`,
    );
    await queryRunner.query(
      `ALTER TABLE "User_Progress_Days" RENAME TO "enrollment_sessions"`,
    );
    await queryRunner.query(
      `ALTER TABLE "ai_monitoring_subscriptions" RENAME TO "subscriptions"`,
    );

    /* ---------------------------- 3. Column renames ---------------------------- */
    await queryRunner.query(
      `ALTER TABLE "refresh_tokens" RENAME COLUMN "isRevoked" TO "is_revoked"`,
    );

    await queryRunner.query(
      `ALTER TABLE "exercises" RENAME COLUMN "muscleGroup" TO "muscle_group"`,
    );
    await queryRunner.query(
      `ALTER TABLE "exercises" RENAME COLUMN "Instructions" TO "instructions"`,
    );
    await queryRunner.query(
      `ALTER TABLE "exercises" RENAME COLUMN "videoUrl" TO "video_url"`,
    );
    await queryRunner.query(
      `ALTER TABLE "exercises" RENAME COLUMN "videoPublicId" TO "video_public_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "exercises" RENAME COLUMN "videoDuration" TO "video_duration"`,
    );

    await queryRunner.query(
      `ALTER TABLE "workout_plans" RENAME COLUMN "totalDays" TO "total_days"`,
    );
    await queryRunner.query(
      `ALTER TABLE "workout_plans" RENAME COLUMN "sessionsPerWeek" TO "sessions_per_week"`,
    );

    await queryRunner.query(
      `ALTER TABLE "plan_exercises" RENAME COLUMN "dayOfWeek" TO "day_of_week"`,
    );
    await queryRunner.query(
      `ALTER TABLE "plan_exercises" RENAME COLUMN "order" TO "sort_order"`,
    );
    await queryRunner.query(
      `ALTER TABLE "plan_exercises" ALTER COLUMN "reps" TYPE varchar(20) USING "reps"::varchar`,
    );

    await queryRunner.query(
      `ALTER TABLE "payments" RENAME COLUMN "paymentType" TO "payment_type"`,
    );
    await queryRunner.query(
      `ALTER TABLE "payments" RENAME COLUMN "paymentMethod" TO "payment_method"`,
    );
    await queryRunner.query(
      `ALTER TABLE "payments" RENAME COLUMN "paypalOrderId" TO "paypal_order_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "payments" RENAME COLUMN "paypalCaptureId" TO "paypal_capture_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "payments" RENAME COLUMN "relatedId" TO "related_id"`,
    );

    await queryRunner.query(
      `ALTER TABLE "subscriptions" RENAME COLUMN "startDate" TO "start_date"`,
    );
    await queryRunner.query(
      `ALTER TABLE "subscriptions" RENAME COLUMN "endDate" TO "end_date"`,
    );
    await queryRunner.query(
      `ALTER TABLE "subscriptions" RENAME COLUMN "isActive" TO "is_active"`,
    );

    await queryRunner.query(
      `ALTER TABLE "enrollment_sessions" RENAME COLUMN "user_progress_id" TO "enrollment_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "enrollment_sessions" RENAME COLUMN "total_time" TO "total_time_seconds"`,
    );

    /* --------------------- 4. Merge enrollment into progress ------------------- */
    await queryRunner.query(
      `ALTER TABLE "enrollments" ADD COLUMN "status" "enrollments_status_enum" NOT NULL DEFAULT 'active'`,
    );
    await queryRunner.query(
      `ALTER TABLE "enrollments" ADD COLUMN "completed_at" TIMESTAMP`,
    );

    await queryRunner.query(
      `UPDATE "enrollments" e
       SET "status" = ue."status",
           "completed_at" = ue."completed_at",
           "notes" = COALESCE(e."notes", ue."notes")
       FROM "User_Enrollment" ue
       WHERE ue."account_id" = e."account_id" AND ue."plan_id" = e."plan_id"`,
    );
    await queryRunner.query(
      `UPDATE "enrollments"
       SET "status" = 'completed',
           "completed_at" = COALESCE("completed_at", NOW())
       WHERE "completed" = true AND "completed_at" IS NULL`,
    );

    // Bảo toàn các enrollment không có bản ghi User_Progress tương ứng.
    await queryRunner.query(
      `INSERT INTO "enrollments"
         ("id", "account_id", "plan_id", "status", "start_date", "current_week",
          "completed_at", "notes", "created_at", "updated_at", "created_by", "updated_by")
       SELECT ue."id", ue."account_id", ue."plan_id", ue."status",
              ue."enrolled_at"::date, 1, ue."completed_at", ue."notes",
              ue."created_at", ue."updated_at", ue."created_by", ue."updated_by"
       FROM "User_Enrollment" ue
       WHERE NOT EXISTS (
         SELECT 1 FROM "enrollments" e
         WHERE e."account_id" = ue."account_id" AND e."plan_id" = ue."plan_id"
       )`,
    );

    await queryRunner.query(
      `ALTER TABLE "enrollments" ALTER COLUMN "start_date" TYPE date USING "start_date"::date`,
    );
    await queryRunner.query(
      `ALTER TABLE "enrollments" DROP COLUMN "completed"`,
    );

    /* ----------------------- 5. Workout plan creator FK ------------------------ */
    await queryRunner.query(
      `ALTER TABLE "workout_plans" ADD COLUMN "created_by_new" uuid`,
    );
    await queryRunner.query(
      `UPDATE "workout_plans" wp
       SET "created_by_new" = up."account_id"
       FROM "user_profiles" up
       WHERE up."id" = wp."creator_id"`,
    );
    await queryRunner.query(
      `UPDATE "workout_plans"
       SET "created_by_new" = (SELECT "id" FROM "accounts" ORDER BY "created_at" LIMIT 1)
       WHERE "created_by_new" IS NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "workout_plans" DROP COLUMN "creator_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "workout_plans" DROP COLUMN "created_by"`,
    );
    await queryRunner.query(
      `ALTER TABLE "workout_plans" RENAME COLUMN "created_by_new" TO "created_by"`,
    );
    await queryRunner.query(
      `ALTER TABLE "workout_plans" ALTER COLUMN "created_by" SET NOT NULL`,
    );

    /* ------------------------- 6. Foreign keys & unique ------------------------ */
    await this.dropForeignKeys(queryRunner, 'enrollments');
    await this.dropForeignKeys(queryRunner, 'enrollment_sessions');
    await this.dropForeignKeys(queryRunner, 'user_profiles');
    await this.dropForeignKeys(queryRunner, 'refresh_tokens');
    await this.dropForeignKeys(queryRunner, 'payments');
    await this.dropForeignKeys(queryRunner, 'subscriptions');

    await queryRunner.query(
      `ALTER TABLE "enrollments"
       ADD CONSTRAINT "UQ_enrollments_account_plan" UNIQUE ("account_id", "plan_id")`,
    );
    await queryRunner.query(
      `ALTER TABLE "enrollments"
       ADD CONSTRAINT "FK_enrollments_account"
       FOREIGN KEY ("account_id") REFERENCES "accounts"("id") ON DELETE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "enrollments"
       ADD CONSTRAINT "FK_enrollments_plan"
       FOREIGN KEY ("plan_id") REFERENCES "workout_plans"("id") ON DELETE RESTRICT`,
    );

    await queryRunner.query(
      `ALTER TABLE "enrollment_sessions"
       ADD CONSTRAINT "UQ_enrollment_sessions_enrollment_day"
       UNIQUE ("enrollment_id", "day_number")`,
    );
    await queryRunner.query(
      `ALTER TABLE "enrollment_sessions"
       ADD CONSTRAINT "FK_enrollment_sessions_enrollment"
       FOREIGN KEY ("enrollment_id") REFERENCES "enrollments"("id") ON DELETE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "enrollment_sessions" DROP COLUMN "completed"`,
    );

    await queryRunner.query(
      `ALTER TABLE "user_profiles"
       ADD CONSTRAINT "FK_user_profiles_account"
       FOREIGN KEY ("account_id") REFERENCES "accounts"("id") ON DELETE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "refresh_tokens"
       ADD CONSTRAINT "FK_refresh_tokens_account"
       FOREIGN KEY ("account_id") REFERENCES "accounts"("id") ON DELETE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "payments"
       ADD CONSTRAINT "FK_payments_account"
       FOREIGN KEY ("account_id") REFERENCES "accounts"("id") ON DELETE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "subscriptions"
       ADD CONSTRAINT "FK_subscriptions_account"
       FOREIGN KEY ("account_id") REFERENCES "accounts"("id") ON DELETE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "subscriptions"
       ADD CONSTRAINT "FK_subscriptions_payment"
       FOREIGN KEY ("payment_id") REFERENCES "payments"("id") ON DELETE SET NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "workout_plans"
       ADD CONSTRAINT "FK_workout_plans_created_by"
       FOREIGN KEY ("created_by") REFERENCES "accounts"("id") ON DELETE RESTRICT`,
    );

    /* -------------------------------- 7. Cleanup ------------------------------- */
    await queryRunner.query(`DROP TABLE IF EXISTS "User_Enrollment"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "videos"`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    /* ------------------------- 1. Restore old tables -------------------------- */
    await queryRunner.query(
      `CREATE TABLE IF NOT EXISTS "videos" (
         "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
         "title" character varying,
         "url" character varying,
         CONSTRAINT "PK_videos" PRIMARY KEY ("id")
       )`,
    );

    await queryRunner.query(
      `CREATE TABLE IF NOT EXISTS "User_Enrollment" (
         "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
         "account_id" uuid NOT NULL,
         "plan_id" uuid NOT NULL,
         "status" "enrollments_status_enum" NOT NULL DEFAULT 'active',
         "enrolled_at" TIMESTAMP NOT NULL DEFAULT NOW(),
         "completed_at" TIMESTAMP,
         "notes" character varying,
         "created_at" TIMESTAMP NOT NULL DEFAULT NOW(),
         "updated_at" TIMESTAMP NOT NULL DEFAULT NOW(),
         "created_by" character varying,
         "updated_by" character varying,
         CONSTRAINT "PK_User_Enrollment" PRIMARY KEY ("id")
       )`,
    );
    await queryRunner.query(
      `INSERT INTO "User_Enrollment"
         ("id", "account_id", "plan_id", "status", "enrolled_at",
          "completed_at", "notes", "created_at", "updated_at", "created_by", "updated_by")
       SELECT e."id", e."account_id", e."plan_id", e."status",
              e."created_at", e."completed_at", e."notes",
              e."created_at", e."updated_at", e."created_by", e."updated_by"
       FROM "enrollments" e
       ON CONFLICT DO NOTHING`,
    );

    await queryRunner.query(
      `ALTER TABLE "enrollment_sessions" ADD COLUMN "completed" boolean NOT NULL DEFAULT false`,
    );
    await queryRunner.query(
      `UPDATE "enrollment_sessions"
       SET "completed" = ("completed_at" IS NOT NULL)`,
    );
    await queryRunner.query(
      `ALTER TABLE "enrollment_sessions" RENAME COLUMN "enrollment_id" TO "user_progress_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "enrollment_sessions" RENAME COLUMN "total_time_seconds" TO "total_time"`,
    );

    await queryRunner.query(
      `ALTER TABLE "enrollments" ADD COLUMN "completed" boolean NOT NULL DEFAULT false`,
    );
    await queryRunner.query(
      `UPDATE "enrollments" SET "completed" = ("status" = 'completed')`,
    );
    await queryRunner.query(
      `ALTER TABLE "enrollments" DROP COLUMN "status"`,
    );
    await queryRunner.query(
      `ALTER TABLE "enrollments" DROP COLUMN "completed_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "enrollments"
       ALTER COLUMN "start_date" TYPE character varying USING "start_date"::varchar`,
    );

    await queryRunner.query(
      `ALTER TABLE "enrollments" DROP CONSTRAINT IF EXISTS "UQ_enrollments_account_plan"`,
    );
    await this.dropForeignKeys(queryRunner, 'enrollments');
    await this.dropForeignKeys(queryRunner, 'enrollment_sessions');
    await this.dropForeignKeys(queryRunner, 'user_profiles');
    await this.dropForeignKeys(queryRunner, 'refresh_tokens');
    await this.dropForeignKeys(queryRunner, 'payments');
    await this.dropForeignKeys(queryRunner, 'subscriptions');
    await queryRunner.query(
      `ALTER TABLE "workout_plans"
       DROP CONSTRAINT IF EXISTS "FK_workout_plans_created_by"`,
    );

    /* ------------------------- 2. Restore old columns ------------------------- */
    await queryRunner.query(
      `ALTER TABLE "workout_plans" ADD COLUMN "creator_id" uuid`,
    );
    await queryRunner.query(
      `UPDATE "workout_plans" wp
       SET "creator_id" = up."id"
       FROM "user_profiles" up
       WHERE up."account_id" = wp."created_by"`,
    );
    await queryRunner.query(
      `ALTER TABLE "workout_plans" ADD COLUMN "created_by_old" character varying`,
    );
    await queryRunner.query(
      `UPDATE "workout_plans" SET "created_by_old" = "created_by"::varchar`,
    );
    await queryRunner.query(
      `ALTER TABLE "workout_plans" DROP COLUMN "created_by"`,
    );
    await queryRunner.query(
      `ALTER TABLE "workout_plans" RENAME COLUMN "created_by_old" TO "created_by"`,
    );

    await queryRunner.query(
      `ALTER TABLE "plan_exercises" ALTER COLUMN "reps" TYPE integer USING "reps"::integer`,
    );
    await queryRunner.query(
      `ALTER TABLE "plan_exercises" RENAME COLUMN "sort_order" TO "order"`,
    );
    await queryRunner.query(
      `ALTER TABLE "plan_exercises" RENAME COLUMN "day_of_week" TO "dayOfWeek"`,
    );

    await queryRunner.query(
      `ALTER TABLE "workout_plans" RENAME COLUMN "total_days" TO "totalDays"`,
    );
    await queryRunner.query(
      `ALTER TABLE "workout_plans" RENAME COLUMN "sessions_per_week" TO "sessionsPerWeek"`,
    );

    await queryRunner.query(
      `ALTER TABLE "exercises" RENAME COLUMN "muscle_group" TO "muscleGroup"`,
    );
    await queryRunner.query(
      `ALTER TABLE "exercises" RENAME COLUMN "instructions" TO "Instructions"`,
    );
    await queryRunner.query(
      `ALTER TABLE "exercises" RENAME COLUMN "video_url" TO "videoUrl"`,
    );
    await queryRunner.query(
      `ALTER TABLE "exercises" RENAME COLUMN "video_public_id" TO "videoPublicId"`,
    );
    await queryRunner.query(
      `ALTER TABLE "exercises" RENAME COLUMN "video_duration" TO "videoDuration"`,
    );

    await queryRunner.query(
      `ALTER TABLE "refresh_tokens" RENAME COLUMN "is_revoked" TO "isRevoked"`,
    );

    await queryRunner.query(
      `ALTER TABLE "payments" RENAME COLUMN "payment_type" TO "paymentType"`,
    );
    await queryRunner.query(
      `ALTER TABLE "payments" RENAME COLUMN "payment_method" TO "paymentMethod"`,
    );
    await queryRunner.query(
      `ALTER TABLE "payments" RENAME COLUMN "paypal_order_id" TO "paypalOrderId"`,
    );
    await queryRunner.query(
      `ALTER TABLE "payments" RENAME COLUMN "paypal_capture_id" TO "paypalCaptureId"`,
    );
    await queryRunner.query(
      `ALTER TABLE "payments" RENAME COLUMN "related_id" TO "relatedId"`,
    );

    await queryRunner.query(
      `ALTER TABLE "subscriptions" RENAME COLUMN "start_date" TO "startDate"`,
    );
    await queryRunner.query(
      `ALTER TABLE "subscriptions" RENAME COLUMN "end_date" TO "endDate"`,
    );
    await queryRunner.query(
      `ALTER TABLE "subscriptions" RENAME COLUMN "is_active" TO "isActive"`,
    );

    /* ----------------------------- 3. Table names ----------------------------- */
    await queryRunner.query(
      `ALTER TABLE "subscriptions" RENAME TO "ai_monitoring_subscriptions"`,
    );
    await queryRunner.query(
      `ALTER TABLE "enrollment_sessions" RENAME TO "User_Progress_Days"`,
    );
    await queryRunner.query(
      `ALTER TABLE "enrollments" RENAME TO "User_Progress"`,
    );
    await queryRunner.query(
      `ALTER TABLE "plan_exercises" RENAME TO "Plan_Exercises"`,
    );
    await queryRunner.query(
      `ALTER TABLE "workout_plans" RENAME TO "Workout_Plans"`,
    );
    await queryRunner.query(`ALTER TABLE "exercises" RENAME TO "Exercises"`);
    await queryRunner.query(
      `ALTER TABLE "refresh_tokens" RENAME TO "refresh_token"`,
    );
    await queryRunner.query(`ALTER TABLE "user_profiles" RENAME TO "Users"`);
    await queryRunner.query(`ALTER TABLE "accounts" RENAME TO "account"`);

    /* ------------------------------ 4. Enum types ----------------------------- */
    await queryRunner.query(
      `ALTER TYPE "payments_payment_method_enum" RENAME TO "payments_paymentmethod_enum"`,
    );
    await queryRunner.query(
      `ALTER TYPE "payments_payment_type_enum" RENAME TO "payments_paymenttype_enum"`,
    );
    await queryRunner.query(
      `ALTER TYPE "subscriptions_status_enum" RENAME TO "ai_monitoring_subscriptions_status_enum"`,
    );
    await queryRunner.query(
      `ALTER TYPE "enrollments_status_enum" RENAME TO "User_Enrollment_status_enum"`,
    );
    await queryRunner.query(
      `ALTER TYPE "plan_exercises_day_of_week_enum" RENAME TO "Plan_Exercises_dayofweek_enum"`,
    );
    await queryRunner.query(
      `ALTER TYPE "workout_plans_difficulty_enum" RENAME TO "Workout_Plans_difficulty_enum"`,
    );
    await queryRunner.query(
      `ALTER TYPE "exercises_difficulty_enum" RENAME TO "Exercises_difficulty_enum"`,
    );
    await queryRunner.query(
      `ALTER TYPE "user_profiles_fitness_goal_enum" RENAME TO "Users_fitness_goal_enum"`,
    );
    await queryRunner.query(
      `ALTER TYPE "user_profiles_fitness_level_enum" RENAME TO "Users_fitness_level_enum"`,
    );
    await queryRunner.query(
      `ALTER TYPE "accounts_role_enum" RENAME TO "account_role_enum"`,
    );
  }

  /** Drop toàn bộ FK của bảng để tránh phụ thuộc tên constraint cũ. */
  private async dropForeignKeys(queryRunner: QueryRunner, table: string) {
    await queryRunner.query(`
      DO $$
      DECLARE constraint_record RECORD;
      BEGIN
        FOR constraint_record IN
          SELECT conname FROM pg_constraint
          WHERE conrelid = '"${table}"'::regclass AND contype = 'f'
        LOOP
          EXECUTE format('ALTER TABLE %I DROP CONSTRAINT %I', '${table}', constraint_record.conname);
        END LOOP;
      END $$;
    `);
  }
}
