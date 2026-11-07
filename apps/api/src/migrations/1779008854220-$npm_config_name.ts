import { MigrationInterface, QueryRunner } from "typeorm";

export class  $npmConfigName1779008854220 implements MigrationInterface {
    name = ' $npmConfigName1779008854220'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "User_Enrollment" DROP CONSTRAINT "FK_32250fa4495c9e0b908192ea600"`);
        await queryRunner.query(`ALTER TABLE "User_Enrollment" RENAME COLUMN "user_id" TO "account_id"`);
        await queryRunner.query(`ALTER TABLE "Workout_Plans" ALTER COLUMN "price" TYPE numeric`);
        await queryRunner.query(`ALTER TABLE "Workout_Plans" ALTER COLUMN "ai_monitoring_fee" TYPE numeric`);
        await queryRunner.query(`ALTER TABLE "User_Enrollment" ADD CONSTRAINT "FK_1ea9aacc4ecb6f4416309615c1a" FOREIGN KEY ("account_id") REFERENCES "account"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "User_Enrollment" DROP CONSTRAINT "FK_1ea9aacc4ecb6f4416309615c1a"`);
        await queryRunner.query(`ALTER TABLE "Workout_Plans" ALTER COLUMN "ai_monitoring_fee" TYPE numeric`);
        await queryRunner.query(`ALTER TABLE "Workout_Plans" ALTER COLUMN "price" TYPE numeric`);
        await queryRunner.query(`ALTER TABLE "User_Enrollment" RENAME COLUMN "account_id" TO "user_id"`);
        await queryRunner.query(`ALTER TABLE "User_Enrollment" ADD CONSTRAINT "FK_32250fa4495c9e0b908192ea600" FOREIGN KEY ("user_id") REFERENCES "Users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

}
