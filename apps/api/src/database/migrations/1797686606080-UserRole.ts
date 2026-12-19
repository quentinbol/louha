import type { MigrationInterface, QueryRunner } from "typeorm";

export class UserRole1797686606080 implements MigrationInterface {
  name = "UserRole1797686606080";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "users" ALTER COLUMN "role" SET DEFAULT 'user'`);
    await queryRunner.query(`UPDATE "users" SET "role" = 'user' WHERE "role" = 'member'`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "users" ALTER COLUMN "role" SET DEFAULT 'member'`);
    await queryRunner.query(`UPDATE "users" SET "role" = 'member' WHERE "role" = 'user'`);
  }
}
