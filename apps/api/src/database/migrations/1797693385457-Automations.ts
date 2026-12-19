import type { MigrationInterface, QueryRunner } from "typeorm";

export class Automations1797693385457 implements MigrationInterface {
  name = "Automations1797693385457";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "automations" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "title" character varying(60) NOT NULL, "instructions" text NOT NULL, "daily_at" character varying(5) NOT NULL, "days" smallint array NOT NULL, CONSTRAINT "PK_34c2cc382fc780ea36f7c478192" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(`ALTER TABLE "job_states" ADD "enabled" boolean NOT NULL DEFAULT true`);
    await queryRunner.query(`ALTER TABLE "job_states" ADD "active_since" TIMESTAMP WITH TIME ZONE`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "job_states" DROP COLUMN "active_since"`);
    await queryRunner.query(`ALTER TABLE "job_states" DROP COLUMN "enabled"`);
    await queryRunner.query(`DROP TABLE "automations"`);
  }
}
