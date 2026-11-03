import { MigrationInterface, QueryRunner } from "typeorm";

export class  $npmConfigName1772786469920 implements MigrationInterface {
    name = ' $npmConfigName1772786469920'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "account" DROP CONSTRAINT "FK_efef1e5fdbe318a379c06678c51"`);
        await queryRunner.query(`ALTER TABLE "account" DROP CONSTRAINT "REL_efef1e5fdbe318a379c06678c5"`);
        await queryRunner.query(`ALTER TABLE "account" DROP COLUMN "user_id"`);
        await queryRunner.query(`ALTER TABLE "Users" ADD "account_id" uuid NOT NULL`);
        await queryRunner.query(`ALTER TABLE "Users" ADD CONSTRAINT "UQ_8d8ce03c89dafd9495be1956bb7" UNIQUE ("account_id")`);
        await queryRunner.query(`ALTER TABLE "Users" ADD CONSTRAINT "FK_8d8ce03c89dafd9495be1956bb7" FOREIGN KEY ("account_id") REFERENCES "account"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "Users" DROP CONSTRAINT "FK_8d8ce03c89dafd9495be1956bb7"`);
        await queryRunner.query(`ALTER TABLE "Users" DROP CONSTRAINT "UQ_8d8ce03c89dafd9495be1956bb7"`);
        await queryRunner.query(`ALTER TABLE "Users" DROP COLUMN "account_id"`);
        await queryRunner.query(`ALTER TABLE "account" ADD "user_id" uuid`);
        await queryRunner.query(`ALTER TABLE "account" ADD CONSTRAINT "REL_efef1e5fdbe318a379c06678c5" UNIQUE ("user_id")`);
        await queryRunner.query(`ALTER TABLE "account" ADD CONSTRAINT "FK_efef1e5fdbe318a379c06678c51" FOREIGN KEY ("user_id") REFERENCES "Users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

}
