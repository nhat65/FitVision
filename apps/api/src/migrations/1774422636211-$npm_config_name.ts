import { MigrationInterface, QueryRunner } from "typeorm";

export class  $npmConfigName1774422636211 implements MigrationInterface {
    name = ' $npmConfigName1774422636211'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "User_Progress" ADD "completed_days" integer NOT NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "User_Progress" DROP COLUMN "completed_days"`);
    }

}
