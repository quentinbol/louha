import type { MigrationInterface, QueryRunner } from "typeorm";

export class LiveTeamsIngestion1797682923878 implements MigrationInterface {
  name = "LiveTeamsIngestion1797682923878";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "teams_messages" ADD "external_id" character varying(64)`);
    await queryRunner.query(
      `ALTER TABLE "teams_messages" ADD "author_name" character varying(120)`,
    );
    await queryRunner.query(`ALTER TABLE "teams_messages" ADD "edited_at" TIMESTAMP`);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_09e6f00ae599a914f3a0fe3522" ON "teams_messages" ("external_id")`,
    );
    // Widen in place (keeps the legacy channel names): live Teams channel names can be longer.
    await queryRunner.query(
      `ALTER TABLE "teams_messages" ALTER COLUMN "channel" TYPE character varying(120)`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "teams_messages" ALTER COLUMN "channel" TYPE character varying(40)`,
    );
    await queryRunner.query(`DROP INDEX "public"."IDX_09e6f00ae599a914f3a0fe3522"`);
    await queryRunner.query(`ALTER TABLE "teams_messages" DROP COLUMN "edited_at"`);
    await queryRunner.query(`ALTER TABLE "teams_messages" DROP COLUMN "author_name"`);
    await queryRunner.query(`ALTER TABLE "teams_messages" DROP COLUMN "external_id"`);
  }
}
