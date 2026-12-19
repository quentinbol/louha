import type { MigrationInterface, QueryRunner } from "typeorm";

export class EmailMessageId1797684067899 implements MigrationInterface {
  name = "EmailMessageId1797684067899";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "emails" ADD "message_id" character varying(255)`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "emails" DROP COLUMN "message_id"`);
  }
}
