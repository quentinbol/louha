import type { MigrationInterface, QueryRunner } from "typeorm";

export class LiveEmailIngestion1797682273539 implements MigrationInterface {
  name = "LiveEmailIngestion1797682273539";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "emails" ADD "external_id" character varying(64)`);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_e43f84d33d254ab5350144d038" ON "emails" ("external_id")`,
    );
    // Widen in place (keeps existing thread ids): real Message-IDs are longer than 40 chars.
    await queryRunner.query(
      `ALTER TABLE "emails" ALTER COLUMN "thread_key" TYPE character varying(255)`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "emails" ALTER COLUMN "thread_key" TYPE character varying(40)`,
    );
    await queryRunner.query(`DROP INDEX "public"."IDX_e43f84d33d254ab5350144d038"`);
    await queryRunner.query(`ALTER TABLE "emails" DROP COLUMN "external_id"`);
  }
}
