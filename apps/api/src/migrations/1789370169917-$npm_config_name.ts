import { MigrationInterface, QueryRunner } from "typeorm";

export class  $npmConfigName1789370169917 implements MigrationInterface {
    name = ' $npmConfigName1789370169917'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TYPE "public"."videos_status_enum" AS ENUM('pending', 'active', 'failed')`);
        await queryRunner.query(`CREATE TABLE "videos" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "url" character varying NOT NULL, "publicId" character varying NOT NULL, "duration" double precision NOT NULL DEFAULT '0', "format" character varying, "bytes" bigint, "title" character varying, "description" text, "status" "public"."videos_status_enum" NOT NULL DEFAULT 'pending', "userId" uuid NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_e4c86c0cf95aff16e9fb8220f6b" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_876dde2e0803c9a46eac565fc5" ON "videos" ("publicId") `);
        await queryRunner.query(`ALTER TABLE "Workout_Plans" ALTER COLUMN "price" TYPE numeric`);
        await queryRunner.query(`ALTER TABLE "Workout_Plans" ALTER COLUMN "ai_monitoring_fee" TYPE numeric`);
        await queryRunner.query(`ALTER TABLE "videos" ADD CONSTRAINT "FK_9003d36fcc646f797c42074d82b" FOREIGN KEY ("userId") REFERENCES "Users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "videos" DROP CONSTRAINT "FK_9003d36fcc646f797c42074d82b"`);
        await queryRunner.query(`ALTER TABLE "Workout_Plans" ALTER COLUMN "ai_monitoring_fee" TYPE numeric`);
        await queryRunner.query(`ALTER TABLE "Workout_Plans" ALTER COLUMN "price" TYPE numeric`);
        await queryRunner.query(`DROP INDEX "public"."IDX_876dde2e0803c9a46eac565fc5"`);
        await queryRunner.query(`DROP TABLE "videos"`);
        await queryRunner.query(`DROP TYPE "public"."videos_status_enum"`);
    }

}
