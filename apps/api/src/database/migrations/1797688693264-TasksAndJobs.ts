import type { MigrationInterface, QueryRunner } from "typeorm";

export class TasksAndJobs1797688693264 implements MigrationInterface {
  name = "TasksAndJobs1797688693264";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "job_states" ("name" character varying(40) NOT NULL, "cursor" character varying(120), "last_run_at" TIMESTAMP WITH TIME ZONE, "last_status" character varying(10), "last_result" jsonb, "last_error" text, CONSTRAINT "PK_3a40db204af6b88c38faf99a050" PRIMARY KEY ("name"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "tasks" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "title" character varying(200) NOT NULL, "description" text, "kind" character varying(20) NOT NULL DEFAULT 'autre', "status" character varying(10) NOT NULL DEFAULT 'a_faire', "priority" character varying(10) NOT NULL DEFAULT 'normale', "due_at" TIMESTAMP NOT NULL, "all_day" boolean NOT NULL DEFAULT true, "source" character varying(40) NOT NULL DEFAULT 'manuel', "source_key" character varying(120), "client_id" uuid, "contract_id" uuid, "proposal_id" uuid, "email_id" uuid, "teams_message_id" uuid, "completed_at" TIMESTAMP, "data" jsonb NOT NULL DEFAULT '{}', CONSTRAINT "PK_8d12ff38fcc62aaba2cab748772" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(`CREATE INDEX "IDX_bb563fd3f4797f35c81eb0c4b7" ON "tasks"  ("kind") `);
    await queryRunner.query(
      `CREATE INDEX "IDX_6086c8dafbae729a930c04d865" ON "tasks"  ("status") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_5374ac1b4cd44c7384e3c3478b" ON "tasks"  ("due_at") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_16d5f60613b111ce2417811761" ON "tasks"  ("source_key") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_928436d97a43697186374c4ef7" ON "tasks"  ("client_id") `,
    );
    await queryRunner.query(
      `ALTER TABLE "tasks" ADD CONSTRAINT "FK_928436d97a43697186374c4ef77" FOREIGN KEY ("client_id") REFERENCES "clients"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "tasks" ADD CONSTRAINT "FK_dd35bdb872b9065cd75de70e639" FOREIGN KEY ("contract_id") REFERENCES "contracts"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "tasks" ADD CONSTRAINT "FK_68d92d782a9daa40298fad7d5ef" FOREIGN KEY ("proposal_id") REFERENCES "proposals"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "tasks" ADD CONSTRAINT "FK_3699b7562c857d5fd3dd30e06aa" FOREIGN KEY ("email_id") REFERENCES "emails"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "tasks" ADD CONSTRAINT "FK_b8c5ca1fa6a62876304066a7355" FOREIGN KEY ("teams_message_id") REFERENCES "teams_messages"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "tasks" DROP CONSTRAINT "FK_b8c5ca1fa6a62876304066a7355"`);
    await queryRunner.query(`ALTER TABLE "tasks" DROP CONSTRAINT "FK_3699b7562c857d5fd3dd30e06aa"`);
    await queryRunner.query(`ALTER TABLE "tasks" DROP CONSTRAINT "FK_68d92d782a9daa40298fad7d5ef"`);
    await queryRunner.query(`ALTER TABLE "tasks" DROP CONSTRAINT "FK_dd35bdb872b9065cd75de70e639"`);
    await queryRunner.query(`ALTER TABLE "tasks" DROP CONSTRAINT "FK_928436d97a43697186374c4ef77"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_928436d97a43697186374c4ef7"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_16d5f60613b111ce2417811761"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_5374ac1b4cd44c7384e3c3478b"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_6086c8dafbae729a930c04d865"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_bb563fd3f4797f35c81eb0c4b7"`);
    await queryRunner.query(`DROP TABLE "tasks"`);
    await queryRunner.query(`DROP TABLE "job_states"`);
  }
}
