import type { MigrationInterface, QueryRunner } from "typeorm";

export class AppStateAndEmailLinks1797680531904 implements MigrationInterface {
  name = "AppStateAndEmailLinks1797680531904";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "activities" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "kind" character varying(40) NOT NULL, "text" text, "data" jsonb NOT NULL DEFAULT '{}', "client_id" uuid, "contract_id" uuid, "email_id" uuid, "intervention_id" uuid, "employee_id" uuid, CONSTRAINT "PK_7f4004429f731ffb9c88eb486a8" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_38a76d4a61a71249f0676ae092" ON "activities"  ("kind") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_8aa3b964a575c4eb670bbe0a89" ON "activities"  ("client_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_e21bc1904c796d04a5db0aa7d6" ON "activities"  ("contract_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_d3182cd54b9af25c91e1f99868" ON "activities"  ("email_id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "proposals" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "contract_id" uuid NOT NULL, "client_id" uuid NOT NULL, "status" character varying(20) NOT NULL DEFAULT 'brouillon', "tier" character varying(20) NOT NULL, "annual_price" numeric(10,2), "subject" character varying, "body" text, "facts" jsonb NOT NULL DEFAULT '{}', "validated_at" TIMESTAMP WITH TIME ZONE, "sent_at" TIMESTAMP WITH TIME ZONE, "signed_at" TIMESTAMP WITH TIME ZONE, CONSTRAINT "PK_db524c8db8e126a38a2f16d8cac" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_ddea2c3d5dce6cbd10dafd6cfb" ON "proposals"  ("contract_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_fb8736c813e007f9c45a0e2965" ON "proposals"  ("client_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_09d2319018bf917d600ba742c5" ON "proposals"  ("status") `,
    );
    // Backfill existing rows before making the new columns required.
    await queryRunner.query(`ALTER TABLE "contracts" ADD "branch" character varying(10)`);
    await queryRunner.query(
      `UPDATE "contracts" c SET "branch" = cl."branch" FROM "clients" cl WHERE cl."id" = c."client_id"`,
    );
    await queryRunner.query(`ALTER TABLE "contracts" ALTER COLUMN "branch" SET NOT NULL`);
    await queryRunner.query(`ALTER TABLE "emails" ADD "direction" character varying(10)`);
    await queryRunner.query(
      `UPDATE "emails" SET "direction" = CASE WHEN "from_address" LIKE '%@brevane-fc.fr' THEN 'outbound' ELSE 'inbound' END`,
    );
    await queryRunner.query(`ALTER TABLE "emails" ALTER COLUMN "direction" SET NOT NULL`);
    await queryRunner.query(`ALTER TABLE "emails" ADD "client_id" uuid`);
    await queryRunner.query(`ALTER TABLE "emails" ADD "contract_id" uuid`);
    await queryRunner.query(`ALTER TABLE "emails" ADD "category" character varying(30)`);
    await queryRunner.query(`ALTER TABLE "emails" ADD "answered" boolean`);
    await queryRunner.query(
      `CREATE INDEX "IDX_f5230355b091a3cc2f3425cf74" ON "contracts"  ("branch") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_79f951b9e2cfaff41bdcb4640e" ON "emails"  ("direction") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_d8e293448e0fe8cede82e9ee6d" ON "emails"  ("client_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_41ccde062de50b66cddcfa0930" ON "emails"  ("contract_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_7a032a71b09afbbdfacf075187" ON "emails"  ("category") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_2c65ddb788921c6251597ca4c0" ON "emails"  ("answered") `,
    );
    await queryRunner.query(
      `ALTER TABLE "emails" ADD CONSTRAINT "FK_d8e293448e0fe8cede82e9ee6d4" FOREIGN KEY ("client_id") REFERENCES "clients"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "emails" ADD CONSTRAINT "FK_41ccde062de50b66cddcfa09303" FOREIGN KEY ("contract_id") REFERENCES "contracts"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "activities" ADD CONSTRAINT "FK_8aa3b964a575c4eb670bbe0a89d" FOREIGN KEY ("client_id") REFERENCES "clients"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "activities" ADD CONSTRAINT "FK_e21bc1904c796d04a5db0aa7d6b" FOREIGN KEY ("contract_id") REFERENCES "contracts"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "activities" ADD CONSTRAINT "FK_d3182cd54b9af25c91e1f99868e" FOREIGN KEY ("email_id") REFERENCES "emails"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "activities" ADD CONSTRAINT "FK_94043f480943f574f548d73453d" FOREIGN KEY ("intervention_id") REFERENCES "interventions"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "activities" ADD CONSTRAINT "FK_13a6954105c6d057413ae9f6fc8" FOREIGN KEY ("employee_id") REFERENCES "employees"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "proposals" ADD CONSTRAINT "FK_ddea2c3d5dce6cbd10dafd6cfbd" FOREIGN KEY ("contract_id") REFERENCES "contracts"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "proposals" ADD CONSTRAINT "FK_fb8736c813e007f9c45a0e29656" FOREIGN KEY ("client_id") REFERENCES "clients"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "proposals" DROP CONSTRAINT "FK_fb8736c813e007f9c45a0e29656"`,
    );
    await queryRunner.query(
      `ALTER TABLE "proposals" DROP CONSTRAINT "FK_ddea2c3d5dce6cbd10dafd6cfbd"`,
    );
    await queryRunner.query(
      `ALTER TABLE "activities" DROP CONSTRAINT "FK_13a6954105c6d057413ae9f6fc8"`,
    );
    await queryRunner.query(
      `ALTER TABLE "activities" DROP CONSTRAINT "FK_94043f480943f574f548d73453d"`,
    );
    await queryRunner.query(
      `ALTER TABLE "activities" DROP CONSTRAINT "FK_d3182cd54b9af25c91e1f99868e"`,
    );
    await queryRunner.query(
      `ALTER TABLE "activities" DROP CONSTRAINT "FK_e21bc1904c796d04a5db0aa7d6b"`,
    );
    await queryRunner.query(
      `ALTER TABLE "activities" DROP CONSTRAINT "FK_8aa3b964a575c4eb670bbe0a89d"`,
    );
    await queryRunner.query(
      `ALTER TABLE "emails" DROP CONSTRAINT "FK_41ccde062de50b66cddcfa09303"`,
    );
    await queryRunner.query(
      `ALTER TABLE "emails" DROP CONSTRAINT "FK_d8e293448e0fe8cede82e9ee6d4"`,
    );
    await queryRunner.query(`DROP INDEX "public"."IDX_2c65ddb788921c6251597ca4c0"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_7a032a71b09afbbdfacf075187"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_41ccde062de50b66cddcfa0930"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_d8e293448e0fe8cede82e9ee6d"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_79f951b9e2cfaff41bdcb4640e"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_f5230355b091a3cc2f3425cf74"`);
    await queryRunner.query(`ALTER TABLE "emails" DROP COLUMN "answered"`);
    await queryRunner.query(`ALTER TABLE "emails" DROP COLUMN "category"`);
    await queryRunner.query(`ALTER TABLE "emails" DROP COLUMN "contract_id"`);
    await queryRunner.query(`ALTER TABLE "emails" DROP COLUMN "client_id"`);
    await queryRunner.query(`ALTER TABLE "emails" DROP COLUMN "direction"`);
    await queryRunner.query(`ALTER TABLE "contracts" DROP COLUMN "branch"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_09d2319018bf917d600ba742c5"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_fb8736c813e007f9c45a0e2965"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_ddea2c3d5dce6cbd10dafd6cfb"`);
    await queryRunner.query(`DROP TABLE "proposals"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_d3182cd54b9af25c91e1f99868"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_e21bc1904c796d04a5db0aa7d6"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_8aa3b964a575c4eb670bbe0a89"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_38a76d4a61a71249f0676ae092"`);
    await queryRunner.query(`DROP TABLE "activities"`);
  }
}
