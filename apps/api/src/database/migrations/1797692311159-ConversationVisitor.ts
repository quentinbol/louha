import type { MigrationInterface, QueryRunner } from "typeorm";

export class ConversationVisitor1797692311159 implements MigrationInterface {
  name = "ConversationVisitor1797692311159";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "public"."IDX_e368d7597c99f7c419ea06403c"`);
    await queryRunner.query(`ALTER TABLE "ai_conversations" ADD "visitor_id" uuid`);
    await queryRunner.query(
      `CREATE INDEX "IDX_dc47e69de3a83da5540fd10a76" ON "ai_conversations"  ("user_id", "visitor_id", "last_message_at") `,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "public"."IDX_dc47e69de3a83da5540fd10a76"`);
    await queryRunner.query(`ALTER TABLE "ai_conversations" DROP COLUMN "visitor_id"`);
    await queryRunner.query(
      `CREATE INDEX "IDX_e368d7597c99f7c419ea06403c" ON "ai_conversations" USING btree ("last_message_at", "user_id") `,
    );
  }
}
