import type { MigrationInterface, QueryRunner } from "typeorm";

export class EmailTemplates1797687679637 implements MigrationInterface {
  name = "EmailTemplates1797687679637";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "email_templates" ("type" character varying(40) NOT NULL, "subject" character varying(300) NOT NULL, "body" text NOT NULL, "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_ed00bc5c34216c3969792984c1f" PRIMARY KEY ("type"))`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "email_templates"`);
  }
}
