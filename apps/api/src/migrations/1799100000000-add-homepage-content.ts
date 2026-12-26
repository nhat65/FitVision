import { MigrationInterface, QueryRunner } from 'typeorm';

const SEED_EXPERTS = [
  {
    nameVi: 'Nguyễn Thu Hà',
    nameEn: 'Nguyễn Thu Hà',
    roleVi: 'Cố vấn Y học Thể thao & Phục hồi',
    roleEn: 'Sports Medicine & Recovery Advisor',
    credentialVi: 'ThS. Y học Thể thao',
    credentialEn: 'MSc, Sports Medicine',
    bioVi:
      '10 năm theo dõi và phục hồi chấn thương vận động; rà soát ngưỡng an toàn và cảnh báo tư thế.',
    bioEn:
      '10 years in sports injury care and recovery; reviews safety thresholds and form warnings.',
  },
  {
    nameVi: 'Trần Quốc Bảo',
    nameEn: 'Trần Quốc Bảo',
    roleVi: 'Huấn luyện viên Sức mạnh & Điều kiện',
    roleEn: 'Strength & Conditioning Coach',
    credentialVi: 'ThS. Khoa học Thể dục · NASM-CPT',
    credentialEn: 'MSc, Exercise Science · NASM-CPT',
    bioVi:
      '8 năm huấn luyện bodyweight; thiết kế lộ trình theo trình độ và nguyên tắc tăng tải.',
    bioEn:
      '8 years coaching bodyweight training; designs levelled programs built on progressive overload.',
  },
  {
    nameVi: 'Lê Hoàng Nam',
    nameEn: 'Lê Hoàng Nam',
    roleVi: 'Cố vấn AI & Thị giác máy tính',
    roleEn: 'AI & Computer Vision Advisor',
    credentialVi: 'TS. Khoa học Máy tính',
    credentialEn: 'PhD, Computer Science',
    bioVi:
      '8 năm nghiên cứu nhận dạng tư thế; kiểm chứng độ chính xác của bộ đếm rep và góc khớp.',
    bioEn:
      '8 years in pose recognition research; validates rep counting and joint-angle accuracy.',
  },
];

/**
 * Nội dung trang chủ do admin quản lý:
 * - homepage_experts: hồ sơ chuyên gia song ngữ + ảnh Cloudinary.
 * - homepage_featured_programs: các lộ trình admin chọn hiển thị ở trang chủ.
 */
export class AddHomepageContent1799100000000 implements MigrationInterface {
  name = 'AddHomepageContent1799100000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "homepage_experts" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "name_vi" character varying(120) NOT NULL,
        "name_en" character varying(120),
        "role_vi" character varying(160) NOT NULL,
        "role_en" character varying(160),
        "credential_vi" character varying(255),
        "credential_en" character varying(255),
        "bio_vi" text,
        "bio_en" text,
        "photo_url" character varying(500),
        "photo_public_id" character varying(255),
        "sort_order" integer NOT NULL DEFAULT 0,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_homepage_experts" PRIMARY KEY ("id")
      )
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "homepage_featured_programs" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "program_id" uuid NOT NULL,
        "sort_order" integer NOT NULL DEFAULT 0,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_homepage_featured_programs" PRIMARY KEY ("id"),
        CONSTRAINT "FK_homepage_featured_programs_plan" FOREIGN KEY ("program_id")
          REFERENCES "workout_plans"("id") ON DELETE CASCADE
      )
    `);
    await queryRunner.query(
      `CREATE UNIQUE INDEX IF NOT EXISTS "IDX_homepage_featured_programs_program_id" ON "homepage_featured_programs" ("program_id")`,
    );

    const existing = await queryRunner.query(
      `SELECT COUNT(*)::int AS count FROM "homepage_experts"`,
    );
    if (!existing?.[0]?.count) {
      for (let index = 0; index < SEED_EXPERTS.length; index += 1) {
        const expert = SEED_EXPERTS[index];
        await queryRunner.query(
          `INSERT INTO "homepage_experts"
            ("name_vi", "name_en", "role_vi", "role_en", "credential_vi", "credential_en", "bio_vi", "bio_en", "sort_order")
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
          [
            expert.nameVi,
            expert.nameEn,
            expert.roleVi,
            expert.roleEn,
            expert.credentialVi,
            expert.credentialEn,
            expert.bioVi,
            expert.bioEn,
            index,
          ],
        );
      }
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "homepage_featured_programs"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "homepage_experts"`);
  }
}
