import type { MigrationInterface, QueryRunner } from "typeorm";

export class OutgoingEmails1797693528746 implements MigrationInterface {
  name = "OutgoingEmails1797693528746";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "outgoing_emails" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "conversation_id" uuid NOT NULL, "message_id" uuid NOT NULL, "position" integer NOT NULL, "status" character varying(10) NOT NULL DEFAULT 'brouillon', "to_addresses" text array NOT NULL DEFAULT '{}', "cc_addresses" text array NOT NULL DEFAULT '{}', "subject" character varying(300) NOT NULL DEFAULT '', "body" text NOT NULL DEFAULT '', "client_id" uuid, "contract_id" uuid, "reply_to_email_id" uuid, "send_at" TIMESTAMP WITH TIME ZONE, "sent_at" TIMESTAMP WITH TIME ZONE, "error" text, CONSTRAINT "PK_1ed08b7e58bb489239f09b55820" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_f41eb17b63283fe25fec391b34" ON "outgoing_emails"  ("conversation_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_da22622a9723813bbf5fcd1b12" ON "outgoing_emails"  ("status", "send_at") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_897c5f99c02a3223a64bde2038" ON "outgoing_emails"  ("message_id", "position") `,
    );
    await queryRunner.query(
      `ALTER TABLE "outgoing_emails" ADD CONSTRAINT "FK_f41eb17b63283fe25fec391b345" FOREIGN KEY ("conversation_id") REFERENCES "ai_conversations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "outgoing_emails" ADD CONSTRAINT "FK_5b7d0dd787a9e3663f70119e14a" FOREIGN KEY ("message_id") REFERENCES "ai_messages"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "outgoing_emails" ADD CONSTRAINT "FK_1ea0fac693b5d90a49b0dc38f90" FOREIGN KEY ("client_id") REFERENCES "clients"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "outgoing_emails" ADD CONSTRAINT "FK_1a5ab4e00381eb3f200e067b143" FOREIGN KEY ("contract_id") REFERENCES "contracts"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "outgoing_emails" ADD CONSTRAINT "FK_4d964a54e8bf3bef4416c8e4f27" FOREIGN KEY ("reply_to_email_id") REFERENCES "emails"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "outgoing_emails" DROP CONSTRAINT "FK_4d964a54e8bf3bef4416c8e4f27"`,
    );
    await queryRunner.query(
      `ALTER TABLE "outgoing_emails" DROP CONSTRAINT "FK_1a5ab4e00381eb3f200e067b143"`,
    );
    await queryRunner.query(
      `ALTER TABLE "outgoing_emails" DROP CONSTRAINT "FK_1ea0fac693b5d90a49b0dc38f90"`,
    );
    await queryRunner.query(
      `ALTER TABLE "outgoing_emails" DROP CONSTRAINT "FK_5b7d0dd787a9e3663f70119e14a"`,
    );
    await queryRunner.query(
      `ALTER TABLE "outgoing_emails" DROP CONSTRAINT "FK_f41eb17b63283fe25fec391b345"`,
    );
    await queryRunner.query(`DROP INDEX "public"."IDX_897c5f99c02a3223a64bde2038"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_da22622a9723813bbf5fcd1b12"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_f41eb17b63283fe25fec391b34"`);
    await queryRunner.query(`DROP TABLE "outgoing_emails"`);
  }
}
