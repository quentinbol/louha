import type { MigrationInterface, QueryRunner } from "typeorm";

export class JobSchedules1797693694322 implements MigrationInterface {
  name = "JobSchedules1797693694322";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "job_states" ADD "schedule" jsonb`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "job_states" DROP COLUMN "schedule"`);
  }
}
