import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Bảng giá gói giám sát AI bán lẻ. Trước đây giá nằm hardcode ở web nên
 * muốn đổi phải deploy lại; chuyển vào DB để quản trị tại /admin/pricing.
 */
export class AddAiPlans1796000000000 implements MigrationInterface {
  name = 'AddAiPlans1796000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "ai_plans" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "code" varchar(40) NOT NULL,
        "name_vi" varchar(120) NOT NULL,
        "name_en" varchar(120) NOT NULL,
        "price_per_month" numeric(10,2) NOT NULL,
        "total_price" numeric(10,2) NOT NULL,
        "duration_months" integer NOT NULL,
        "badge_vi" varchar(80),
        "badge_en" varchar(80),
        "is_active" boolean NOT NULL DEFAULT true,
        "sort_order" integer NOT NULL DEFAULT 0,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_ai_plans" PRIMARY KEY ("id")
      )
    `);

    await queryRunner.query(
      `CREATE UNIQUE INDEX IF NOT EXISTS "UQ_ai_plans_code" ON "ai_plans" ("code")`,
    );

    // Giá hiện hành: 4,99 US$/tháng; gói 3 tháng 11,97 US$ (3,99 US$/tháng).
    await queryRunner.query(`
      INSERT INTO "ai_plans"
        ("code", "name_vi", "name_en", "price_per_month", "total_price",
         "duration_months", "badge_vi", "badge_en", "is_active", "sort_order")
      VALUES
        ('monthly', '1 tháng', '1 Month', 4.99, 4.99, 1, NULL, NULL, true, 1),
        ('quarterly', '3 tháng', '3 Months', 3.99, 11.97, 3,
         'Tiết kiệm 20%', 'Save 20%', true, 2)
      ON CONFLICT ("code") DO NOTHING
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "ai_plans"`);
  }
}
