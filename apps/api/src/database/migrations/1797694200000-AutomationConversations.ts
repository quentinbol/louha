import type { MigrationInterface, QueryRunner } from "typeorm";

export class AutomationConversations1797694200000 implements MigrationInterface {
  name = "AutomationConversations1797694200000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "ai_conversations" ADD "automation_id" uuid`);
    await queryRunner.query(
      `ALTER TABLE "ai_conversations" ADD "unread" boolean NOT NULL DEFAULT false`,
    );
    await queryRunner.query(`ALTER TABLE "automations" ADD "user_id" uuid`);
    await queryRunner.query(`ALTER TABLE "automations" ADD "visitor_id" uuid`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "automations" DROP COLUMN "visitor_id"`);
    await queryRunner.query(`ALTER TABLE "automations" DROP COLUMN "user_id"`);
    await queryRunner.query(`ALTER TABLE "ai_conversations" DROP COLUMN "unread"`);
    await queryRunner.query(`ALTER TABLE "ai_conversations" DROP COLUMN "automation_id"`);
  }
}
