import { MigrationInterface, QueryRunner } from "typeorm";

export class  $npmConfigName1779013847846 implements MigrationInterface {
    name = ' $npmConfigName1779013847846'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "User_Progress" DROP CONSTRAINT "FK_39045627220c6b43a269bed7158"`);
        await queryRunner.query(`ALTER TABLE "User_Progress" RENAME COLUMN "user_id" TO "account_id"`);
        await queryRunner.query(`ALTER TABLE "Workout_Plans" ALTER COLUMN "price" TYPE numeric`);
        await queryRunner.query(`ALTER TABLE "Workout_Plans" ALTER COLUMN "ai_monitoring_fee" TYPE numeric`);
        await queryRunner.query(`ALTER TABLE "User_Progress" ADD CONSTRAINT "FK_5e952f9e71931de84da303a4ec2" FOREIGN KEY ("account_id") REFERENCES "account"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "User_Progress" DROP CONSTRAINT "FK_5e952f9e71931de84da303a4ec2"`);
        await queryRunner.query(`ALTER TABLE "Workout_Plans" ALTER COLUMN "ai_monitoring_fee" TYPE numeric`);
        await queryRunner.query(`ALTER TABLE "Workout_Plans" ALTER COLUMN "price" TYPE numeric`);
        await queryRunner.query(`ALTER TABLE "User_Progress" RENAME COLUMN "account_id" TO "user_id"`);
        await queryRunner.query(`ALTER TABLE "User_Progress" ADD CONSTRAINT "FK_39045627220c6b43a269bed7158" FOREIGN KEY ("user_id") REFERENCES "Users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

}
