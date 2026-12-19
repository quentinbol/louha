import type { MigrationInterface, QueryRunner } from "typeorm";

export class InitialSchema1797678841432 implements MigrationInterface {
  name = "InitialSchema1797678841432";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "employees" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "reference" character varying(20), "first_name" character varying NOT NULL, "last_name" character varying NOT NULL, "initials" character varying(3), "job_title" character varying, "department" character varying, "branch" character varying(10) NOT NULL, "manager_id" uuid, "hired_on" date, "left_on" date, "contract_type" character varying, "fte_percent" smallint, "technical_level" character varying, "annual_cost_band" character varying, "email" character varying, CONSTRAINT "PK_b9535a98350d5b26e7eb0c26af4" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_d76c6a43bdae40d4e39ddc65eb" ON "employees"  ("reference") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_3fc5b24ad0ffac1e28b1698d98" ON "employees"  ("initials") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_a927eecda70146bdf59674d939" ON "employees"  ("department") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_032b09491f3615cef963ea5fe9" ON "employees"  ("branch") `,
    );
    await queryRunner.query(
      `CREATE TABLE "clients" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "reference" character varying(20), "branch" character varying(10) NOT NULL, "name" character varying NOT NULL, "brand" character varying, "segment" character varying, "address" character varying, "postal_code" character varying(10), "city" character varying, "siret" character varying(14), "contact_name" character varying, "phone" character varying, "email" character varying, "sales_rep_id" uuid, "credit_limit" numeric(12,2), "is_active" boolean NOT NULL DEFAULT true, "customer_since" date, CONSTRAINT "PK_f1ab7cf3a5714dbc6bb4e1c28a4" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_c7edaf5401587567318dc328cc" ON "clients"  ("reference") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_3c40bcc6d067e943b44c2e65dd" ON "clients"  ("branch") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_218af2d13916aa686f0aa38fe5" ON "clients"  ("segment") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_ce6cdde016a08aee6230c42804" ON "clients"  ("siret") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_b48860677afe62cd96e1265948" ON "clients"  ("email") `,
    );
    await queryRunner.query(
      `CREATE TABLE "calls" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "called_at" TIMESTAMP NOT NULL, "queue" character varying(40) NOT NULL, "caller_phone" character varying(30), "client_id" uuid, "wait_seconds" integer NOT NULL DEFAULT '0', "answered" boolean NOT NULL, "talk_seconds" integer NOT NULL DEFAULT '0', "agent_id" uuid, "reason" character varying(40), "note" text, CONSTRAINT "PK_d9171d91f8dd1a649659f1b6a20" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_29b52858d6336c013d5abdf1c3" ON "calls"  ("called_at") `,
    );
    await queryRunner.query(`CREATE INDEX "IDX_965849cb7b7ac8a29d1b7f20bc" ON "calls"  ("queue") `);
    await queryRunner.query(
      `CREATE INDEX "IDX_c1b69c83c5976d6003939b97ba" ON "calls"  ("client_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_a3ca1bbd87a190d6a9eac4b2c5" ON "calls"  ("answered") `,
    );
    await queryRunner.query(
      `CREATE TABLE "contracts" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "reference" character varying(20), "client_id" uuid NOT NULL, "tier" character varying(20) NOT NULL, "start_date" date NOT NULL, "renewal" character varying(10) NOT NULL, "annual_price" numeric(10,2) NOT NULL, "equipment_count" smallint NOT NULL DEFAULT '0', "end_date" date, "status" character varying(20) NOT NULL DEFAULT 'actif', "last_renewal_date" date, CONSTRAINT "PK_2c7b8f3a7b1acdd49497d83d0fb" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_694d5137708b2aac8493482e81" ON "contracts"  ("reference") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_9945462ca96b2c7d0a97e012cd" ON "contracts"  ("client_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_9f15f113007f11de4c6bff844f" ON "contracts"  ("tier") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_063a1fc289dc55a1287a9c8d08" ON "contracts"  ("end_date") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_78fd0b9f9cbfc7869ca4d9f5e3" ON "contracts"  ("status") `,
    );
    await queryRunner.query(
      `CREATE TABLE "documents" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "slug" character varying NOT NULL, "kind" character varying(20) NOT NULL, "language" character varying(2) NOT NULL, "title" character varying NOT NULL, "content" text NOT NULL, CONSTRAINT "PK_ac51aa5181ee2036f5ca482857c" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_7c71e9442b14ae2f2444a98dfe" ON "documents"  ("kind") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_abc598c0067943600147c2a068" ON "documents"  ("slug", "language") `,
    );
    await queryRunner.query(
      `CREATE TABLE "emails" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "reference" character varying(20), "thread_key" character varying(40) NOT NULL, "mailbox" character varying NOT NULL, "sent_at" TIMESTAMP NOT NULL, "from_address" character varying NOT NULL, "to_address" character varying NOT NULL, "subject" character varying, "body" text, "attachments" text array NOT NULL DEFAULT '{}', CONSTRAINT "PK_a54dcebef8d05dca7e839749571" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_ed4a412e79d310e0a3e5115136" ON "emails"  ("reference") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_295f561862b65fb43f2022b4b9" ON "emails"  ("thread_key") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_9e99664478cefa7f773236461a" ON "emails"  ("mailbox") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_bcb3f3fdd3ded8fb73eb9b8ec3" ON "emails"  ("sent_at") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_d2f125ae7fe8a4c40a639d2fd1" ON "emails"  ("from_address") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_f917624b072c1fe338f64dfb1e" ON "emails"  ("to_address") `,
    );
    await queryRunner.query(
      `CREATE TABLE "equipment" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "reference" character varying(20), "client_id" uuid NOT NULL, "type" character varying NOT NULL, "brand" character varying, "model" character varying, "serial_number" character varying, "commissioned_on" date, "sold_by_brevane" boolean, "refrigerant" character varying, "refrigerant_charge_kg" numeric(8,2), "contract_id" uuid, "last_leak_check_on" date, "location" character varying, CONSTRAINT "PK_0722e1b9d6eb19f5874c1678740" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_1be18bdea29ae4170a7b60d20c" ON "equipment"  ("reference") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_bec1735420b5be6ebab2efddf2" ON "equipment"  ("client_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_07770482f484d448acb7eb1444" ON "equipment"  ("type") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_19ef29ba799aea583645fe78da" ON "equipment"  ("contract_id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "parts" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "reference" character varying(40) NOT NULL, "label" character varying NOT NULL, "family" character varying, "brand" character varying, "purchase_price" numeric(10,2), "sale_price" numeric(10,2), "stock_paris" integer NOT NULL DEFAULT '0', "stock_lyon" integer NOT NULL DEFAULT '0', "reorder_threshold" integer NOT NULL DEFAULT '0', CONSTRAINT "PK_daa5595bb8933f49ac00c9ebc79" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_db036958af2d26bceb7c4a9ee2" ON "parts"  ("reference") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_a1c6dd8142f74abbb5d907e8d4" ON "parts"  ("family") `,
    );
    await queryRunner.query(
      `CREATE TABLE "quotes" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "reference" character varying(20), "branch" character varying(10) NOT NULL, "client_id" uuid NOT NULL, "subject" character varying NOT NULL, "origin" character varying, "amount_excl_vat" numeric(12,2) NOT NULL, "status" character varying(20) NOT NULL DEFAULT 'a_envoyer', "requested_on" date, "sent_on" date, "responded_on" date, "drafted_by_id" uuid, "intervention_id" uuid, CONSTRAINT "PK_99a0e8bcbcd8719d3a41f23c263" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_3e5ff1e6bb367037cadbae02c5" ON "quotes"  ("reference") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_fcb38e4e9b314bc6436e42f3b1" ON "quotes"  ("branch") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_c7436620804208a7496ad03aff" ON "quotes"  ("client_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_e1fc1db17214b25db2adc52ffd" ON "quotes"  ("status") `,
    );
    await queryRunner.query(
      `CREATE TABLE "interventions" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "reference" character varying(30), "branch" character varying(10) NOT NULL, "client_id" uuid NOT NULL, "equipment_id" uuid, "equipment_label" character varying, "contract_id" uuid, "technician_id" uuid, "parent_intervention_id" uuid, "quote_id" uuid, "type" character varying(30) NOT NULL, "status" character varying(20) NOT NULL, "priority" character varying(2), "channel" character varying(20), "requested_at" TIMESTAMP, "scheduled_date" date, "time_slot" character varying(20), "started_at" TIMESTAMP, "travel_minutes" smallint, "on_site_minutes" smallint, "equipment_count" smallint, "reported_symptom" text, "outcome" character varying(20), "fault_code" character varying(20), "report" text, "dispatch_notes" text, "awaited_part_id" uuid, CONSTRAINT "PK_39babe074cbaa90750582bfc38d" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_25f5f10187d1bc491e74cabfc7" ON "interventions"  ("reference") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_4cd8b20aa6fce9dd64382981ee" ON "interventions"  ("branch") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_70b80ba224f37b5488a164f538" ON "interventions"  ("client_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_9f29ca23e5f5880ea594d6c5a8" ON "interventions"  ("equipment_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_b68316c6cbea91454f0ab19fe6" ON "interventions"  ("contract_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_0b0053b93f4d32aab268fe2451" ON "interventions"  ("technician_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_b9447b34b4b1ee4055716171aa" ON "interventions"  ("type") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_33fc2e2f12b52b1f0e9f0cce31" ON "interventions"  ("status") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_e9936ceb87a1568b0f88207fdd" ON "interventions"  ("requested_at") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_9fac99570930fe338260bfd635" ON "interventions"  ("scheduled_date") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_40cf101560e844f407d1a96f91" ON "interventions"  ("outcome") `,
    );
    await queryRunner.query(
      `CREATE TABLE "intervention_parts" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "intervention_id" uuid NOT NULL, "part_id" uuid NOT NULL, "quantity" integer NOT NULL DEFAULT '1', "source" character varying(20), CONSTRAINT "PK_715466fa4dc1a66e082ec6ed56b" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_ded3b9a7bb2a8ad8909e2e3f2d" ON "intervention_parts"  ("intervention_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_0ced107a66f74ae59793bb2b90" ON "intervention_parts"  ("part_id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "invoices" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "reference" character varying(30), "branch" character varying(10) NOT NULL, "client_id" uuid, "client_label" character varying, "category" character varying(20) NOT NULL, "intervention_id" uuid, "contract_id" uuid, "issued_on" date NOT NULL, "amount_excl_vat" numeric(12,2) NOT NULL, "vat_amount" numeric(12,2) NOT NULL, "amount_incl_vat" numeric(12,2) NOT NULL, "due_on" date, "paid_on" date, "reminder_count" smallint NOT NULL DEFAULT '0', CONSTRAINT "PK_668cef7c22a427fd822cc1be3ce" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_d55c1c55e7737a5a7ec5220692" ON "invoices"  ("reference") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_7739107c58a32f6703f40d5fbb" ON "invoices"  ("branch") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_5534ba11e10f1a9953cbdaabf1" ON "invoices"  ("client_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_191a5435be4e812ae6e2ce4bb8" ON "invoices"  ("category") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_edcf7b52c863780f139ca5ec5d" ON "invoices"  ("intervention_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_2a1393659dc4aa043ed203c888" ON "invoices"  ("contract_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_c1dc6b8b9b65d21498977dfaf2" ON "invoices"  ("issued_on") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_1307eaca2065fe210c306df002" ON "invoices"  ("paid_on") `,
    );
    await queryRunner.query(
      `CREATE TABLE "teams_messages" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "reference" character varying(20), "channel" character varying(40) NOT NULL, "sent_at" TIMESTAMP NOT NULL, "author_id" uuid, "text" text NOT NULL, "reply_to_id" uuid, CONSTRAINT "PK_3a84c9343221f1093eda7ddb580" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_2e7f2e79a7f58f259c1fd140c3" ON "teams_messages"  ("reference") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_03be1509c24d95804704465d9b" ON "teams_messages"  ("channel") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_1be29a24a81b235c2d72af5010" ON "teams_messages"  ("sent_at") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_f3f5ea097e9c9728ee31ff2ff3" ON "teams_messages"  ("reply_to_id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "technician_shifts" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "technician_id" uuid NOT NULL, "date" date NOT NULL, "status" character varying(20) NOT NULL, "on_call" boolean NOT NULL DEFAULT false, CONSTRAINT "PK_6fada020eeff378534e6fbc7485" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_0feab0aeb60e296e10e87067c9" ON "technician_shifts"  ("date") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_8490c6d0400df8cea4718283b1" ON "technician_shifts"  ("technician_id", "date") `,
    );
    await queryRunner.query(
      `CREATE TABLE "van_stock_items" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "technician_id" uuid NOT NULL, "part_id" uuid NOT NULL, "quantity" integer NOT NULL DEFAULT '0', "target_quantity" integer NOT NULL DEFAULT '0', CONSTRAINT "PK_28270f720366e2f5819ae68c1e1" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_c3452576c2bc792ef0301009ab" ON "van_stock_items"  ("part_id") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_c4bbbacf4e8a84f606e312f472" ON "van_stock_items"  ("technician_id", "part_id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "warranty_claims" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "reference" character varying(20), "intervention_id" uuid, "equipment_id" uuid, "part_id" uuid, "manufacturer" character varying, "claimed_on" date, "claimed_amount" numeric(10,2), "status" character varying(20) NOT NULL DEFAULT 'en_attente', "credit_amount" numeric(10,2) NOT NULL DEFAULT '0', "filed_by_id" uuid, CONSTRAINT "PK_10984f957c4bc90ec2b9170214e" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_7700f8571e6f57f596f8b7ea64" ON "warranty_claims"  ("reference") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_0e43e66744f6264cf07b26b9f7" ON "warranty_claims"  ("intervention_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_97b395536941e07e42fa276673" ON "warranty_claims"  ("status") `,
    );
    await queryRunner.query(
      `ALTER TABLE "employees" ADD CONSTRAINT "FK_bcdf921072a19dd2758a628c5c0" FOREIGN KEY ("manager_id") REFERENCES "employees"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "clients" ADD CONSTRAINT "FK_17d2fcde8a60e7d591a13939250" FOREIGN KEY ("sales_rep_id") REFERENCES "employees"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "calls" ADD CONSTRAINT "FK_c1b69c83c5976d6003939b97ba9" FOREIGN KEY ("client_id") REFERENCES "clients"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "calls" ADD CONSTRAINT "FK_41eb007cd2aa579cf99aa2341c9" FOREIGN KEY ("agent_id") REFERENCES "employees"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "contracts" ADD CONSTRAINT "FK_9945462ca96b2c7d0a97e012cdc" FOREIGN KEY ("client_id") REFERENCES "clients"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "equipment" ADD CONSTRAINT "FK_bec1735420b5be6ebab2efddf2a" FOREIGN KEY ("client_id") REFERENCES "clients"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "equipment" ADD CONSTRAINT "FK_19ef29ba799aea583645fe78da7" FOREIGN KEY ("contract_id") REFERENCES "contracts"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "quotes" ADD CONSTRAINT "FK_c7436620804208a7496ad03aff9" FOREIGN KEY ("client_id") REFERENCES "clients"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "quotes" ADD CONSTRAINT "FK_3aa50a2cac7cd8a494e7202668a" FOREIGN KEY ("drafted_by_id") REFERENCES "employees"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "quotes" ADD CONSTRAINT "FK_713ba22a033c7b7fe8bcef654e9" FOREIGN KEY ("intervention_id") REFERENCES "interventions"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "interventions" ADD CONSTRAINT "FK_70b80ba224f37b5488a164f5384" FOREIGN KEY ("client_id") REFERENCES "clients"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "interventions" ADD CONSTRAINT "FK_9f29ca23e5f5880ea594d6c5a87" FOREIGN KEY ("equipment_id") REFERENCES "equipment"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "interventions" ADD CONSTRAINT "FK_b68316c6cbea91454f0ab19fe69" FOREIGN KEY ("contract_id") REFERENCES "contracts"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "interventions" ADD CONSTRAINT "FK_0b0053b93f4d32aab268fe2451e" FOREIGN KEY ("technician_id") REFERENCES "employees"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "interventions" ADD CONSTRAINT "FK_e28cefc89a52694e03980e296d8" FOREIGN KEY ("parent_intervention_id") REFERENCES "interventions"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "interventions" ADD CONSTRAINT "FK_b9cc79b9f7e79afd96d65af15b7" FOREIGN KEY ("quote_id") REFERENCES "quotes"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "interventions" ADD CONSTRAINT "FK_ccf1c0e5bb8f19937c4dbbc30d9" FOREIGN KEY ("awaited_part_id") REFERENCES "parts"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "intervention_parts" ADD CONSTRAINT "FK_ded3b9a7bb2a8ad8909e2e3f2d1" FOREIGN KEY ("intervention_id") REFERENCES "interventions"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "intervention_parts" ADD CONSTRAINT "FK_0ced107a66f74ae59793bb2b908" FOREIGN KEY ("part_id") REFERENCES "parts"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "invoices" ADD CONSTRAINT "FK_5534ba11e10f1a9953cbdaabf16" FOREIGN KEY ("client_id") REFERENCES "clients"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "invoices" ADD CONSTRAINT "FK_edcf7b52c863780f139ca5ec5dc" FOREIGN KEY ("intervention_id") REFERENCES "interventions"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "invoices" ADD CONSTRAINT "FK_2a1393659dc4aa043ed203c8886" FOREIGN KEY ("contract_id") REFERENCES "contracts"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "teams_messages" ADD CONSTRAINT "FK_04d321a6f95caa6d5e154eac54c" FOREIGN KEY ("author_id") REFERENCES "employees"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "teams_messages" ADD CONSTRAINT "FK_f3f5ea097e9c9728ee31ff2ff33" FOREIGN KEY ("reply_to_id") REFERENCES "teams_messages"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "technician_shifts" ADD CONSTRAINT "FK_72ceed6ceefa02edc7f832f678a" FOREIGN KEY ("technician_id") REFERENCES "employees"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "van_stock_items" ADD CONSTRAINT "FK_5c71875b3bc8d8b03b594a5f45d" FOREIGN KEY ("technician_id") REFERENCES "employees"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "van_stock_items" ADD CONSTRAINT "FK_c3452576c2bc792ef0301009ab2" FOREIGN KEY ("part_id") REFERENCES "parts"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "warranty_claims" ADD CONSTRAINT "FK_0e43e66744f6264cf07b26b9f72" FOREIGN KEY ("intervention_id") REFERENCES "interventions"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "warranty_claims" ADD CONSTRAINT "FK_fae83876f69c906a61d8cdea49d" FOREIGN KEY ("equipment_id") REFERENCES "equipment"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "warranty_claims" ADD CONSTRAINT "FK_917cd18f8616894d703fa4a7749" FOREIGN KEY ("part_id") REFERENCES "parts"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "warranty_claims" ADD CONSTRAINT "FK_022369dd1915432cb939846f198" FOREIGN KEY ("filed_by_id") REFERENCES "employees"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "warranty_claims" DROP CONSTRAINT "FK_022369dd1915432cb939846f198"`,
    );
    await queryRunner.query(
      `ALTER TABLE "warranty_claims" DROP CONSTRAINT "FK_917cd18f8616894d703fa4a7749"`,
    );
    await queryRunner.query(
      `ALTER TABLE "warranty_claims" DROP CONSTRAINT "FK_fae83876f69c906a61d8cdea49d"`,
    );
    await queryRunner.query(
      `ALTER TABLE "warranty_claims" DROP CONSTRAINT "FK_0e43e66744f6264cf07b26b9f72"`,
    );
    await queryRunner.query(
      `ALTER TABLE "van_stock_items" DROP CONSTRAINT "FK_c3452576c2bc792ef0301009ab2"`,
    );
    await queryRunner.query(
      `ALTER TABLE "van_stock_items" DROP CONSTRAINT "FK_5c71875b3bc8d8b03b594a5f45d"`,
    );
    await queryRunner.query(
      `ALTER TABLE "technician_shifts" DROP CONSTRAINT "FK_72ceed6ceefa02edc7f832f678a"`,
    );
    await queryRunner.query(
      `ALTER TABLE "teams_messages" DROP CONSTRAINT "FK_f3f5ea097e9c9728ee31ff2ff33"`,
    );
    await queryRunner.query(
      `ALTER TABLE "teams_messages" DROP CONSTRAINT "FK_04d321a6f95caa6d5e154eac54c"`,
    );
    await queryRunner.query(
      `ALTER TABLE "invoices" DROP CONSTRAINT "FK_2a1393659dc4aa043ed203c8886"`,
    );
    await queryRunner.query(
      `ALTER TABLE "invoices" DROP CONSTRAINT "FK_edcf7b52c863780f139ca5ec5dc"`,
    );
    await queryRunner.query(
      `ALTER TABLE "invoices" DROP CONSTRAINT "FK_5534ba11e10f1a9953cbdaabf16"`,
    );
    await queryRunner.query(
      `ALTER TABLE "intervention_parts" DROP CONSTRAINT "FK_0ced107a66f74ae59793bb2b908"`,
    );
    await queryRunner.query(
      `ALTER TABLE "intervention_parts" DROP CONSTRAINT "FK_ded3b9a7bb2a8ad8909e2e3f2d1"`,
    );
    await queryRunner.query(
      `ALTER TABLE "interventions" DROP CONSTRAINT "FK_ccf1c0e5bb8f19937c4dbbc30d9"`,
    );
    await queryRunner.query(
      `ALTER TABLE "interventions" DROP CONSTRAINT "FK_b9cc79b9f7e79afd96d65af15b7"`,
    );
    await queryRunner.query(
      `ALTER TABLE "interventions" DROP CONSTRAINT "FK_e28cefc89a52694e03980e296d8"`,
    );
    await queryRunner.query(
      `ALTER TABLE "interventions" DROP CONSTRAINT "FK_0b0053b93f4d32aab268fe2451e"`,
    );
    await queryRunner.query(
      `ALTER TABLE "interventions" DROP CONSTRAINT "FK_b68316c6cbea91454f0ab19fe69"`,
    );
    await queryRunner.query(
      `ALTER TABLE "interventions" DROP CONSTRAINT "FK_9f29ca23e5f5880ea594d6c5a87"`,
    );
    await queryRunner.query(
      `ALTER TABLE "interventions" DROP CONSTRAINT "FK_70b80ba224f37b5488a164f5384"`,
    );
    await queryRunner.query(
      `ALTER TABLE "quotes" DROP CONSTRAINT "FK_713ba22a033c7b7fe8bcef654e9"`,
    );
    await queryRunner.query(
      `ALTER TABLE "quotes" DROP CONSTRAINT "FK_3aa50a2cac7cd8a494e7202668a"`,
    );
    await queryRunner.query(
      `ALTER TABLE "quotes" DROP CONSTRAINT "FK_c7436620804208a7496ad03aff9"`,
    );
    await queryRunner.query(
      `ALTER TABLE "equipment" DROP CONSTRAINT "FK_19ef29ba799aea583645fe78da7"`,
    );
    await queryRunner.query(
      `ALTER TABLE "equipment" DROP CONSTRAINT "FK_bec1735420b5be6ebab2efddf2a"`,
    );
    await queryRunner.query(
      `ALTER TABLE "contracts" DROP CONSTRAINT "FK_9945462ca96b2c7d0a97e012cdc"`,
    );
    await queryRunner.query(`ALTER TABLE "calls" DROP CONSTRAINT "FK_41eb007cd2aa579cf99aa2341c9"`);
    await queryRunner.query(`ALTER TABLE "calls" DROP CONSTRAINT "FK_c1b69c83c5976d6003939b97ba9"`);
    await queryRunner.query(
      `ALTER TABLE "clients" DROP CONSTRAINT "FK_17d2fcde8a60e7d591a13939250"`,
    );
    await queryRunner.query(
      `ALTER TABLE "employees" DROP CONSTRAINT "FK_bcdf921072a19dd2758a628c5c0"`,
    );
    await queryRunner.query(`DROP INDEX "public"."IDX_97b395536941e07e42fa276673"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_0e43e66744f6264cf07b26b9f7"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_7700f8571e6f57f596f8b7ea64"`);
    await queryRunner.query(`DROP TABLE "warranty_claims"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_c4bbbacf4e8a84f606e312f472"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_c3452576c2bc792ef0301009ab"`);
    await queryRunner.query(`DROP TABLE "van_stock_items"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_8490c6d0400df8cea4718283b1"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_0feab0aeb60e296e10e87067c9"`);
    await queryRunner.query(`DROP TABLE "technician_shifts"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_f3f5ea097e9c9728ee31ff2ff3"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_1be29a24a81b235c2d72af5010"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_03be1509c24d95804704465d9b"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_2e7f2e79a7f58f259c1fd140c3"`);
    await queryRunner.query(`DROP TABLE "teams_messages"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_1307eaca2065fe210c306df002"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_c1dc6b8b9b65d21498977dfaf2"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_2a1393659dc4aa043ed203c888"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_edcf7b52c863780f139ca5ec5d"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_191a5435be4e812ae6e2ce4bb8"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_5534ba11e10f1a9953cbdaabf1"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_7739107c58a32f6703f40d5fbb"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_d55c1c55e7737a5a7ec5220692"`);
    await queryRunner.query(`DROP TABLE "invoices"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_0ced107a66f74ae59793bb2b90"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_ded3b9a7bb2a8ad8909e2e3f2d"`);
    await queryRunner.query(`DROP TABLE "intervention_parts"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_40cf101560e844f407d1a96f91"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_9fac99570930fe338260bfd635"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_e9936ceb87a1568b0f88207fdd"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_33fc2e2f12b52b1f0e9f0cce31"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_b9447b34b4b1ee4055716171aa"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_0b0053b93f4d32aab268fe2451"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_b68316c6cbea91454f0ab19fe6"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_9f29ca23e5f5880ea594d6c5a8"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_70b80ba224f37b5488a164f538"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_4cd8b20aa6fce9dd64382981ee"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_25f5f10187d1bc491e74cabfc7"`);
    await queryRunner.query(`DROP TABLE "interventions"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_e1fc1db17214b25db2adc52ffd"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_c7436620804208a7496ad03aff"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_fcb38e4e9b314bc6436e42f3b1"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_3e5ff1e6bb367037cadbae02c5"`);
    await queryRunner.query(`DROP TABLE "quotes"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_a1c6dd8142f74abbb5d907e8d4"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_db036958af2d26bceb7c4a9ee2"`);
    await queryRunner.query(`DROP TABLE "parts"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_19ef29ba799aea583645fe78da"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_07770482f484d448acb7eb1444"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_bec1735420b5be6ebab2efddf2"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_1be18bdea29ae4170a7b60d20c"`);
    await queryRunner.query(`DROP TABLE "equipment"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_f917624b072c1fe338f64dfb1e"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_d2f125ae7fe8a4c40a639d2fd1"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_bcb3f3fdd3ded8fb73eb9b8ec3"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_9e99664478cefa7f773236461a"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_295f561862b65fb43f2022b4b9"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_ed4a412e79d310e0a3e5115136"`);
    await queryRunner.query(`DROP TABLE "emails"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_abc598c0067943600147c2a068"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_7c71e9442b14ae2f2444a98dfe"`);
    await queryRunner.query(`DROP TABLE "documents"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_78fd0b9f9cbfc7869ca4d9f5e3"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_063a1fc289dc55a1287a9c8d08"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_9f15f113007f11de4c6bff844f"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_9945462ca96b2c7d0a97e012cd"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_694d5137708b2aac8493482e81"`);
    await queryRunner.query(`DROP TABLE "contracts"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_a3ca1bbd87a190d6a9eac4b2c5"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_c1b69c83c5976d6003939b97ba"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_965849cb7b7ac8a29d1b7f20bc"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_29b52858d6336c013d5abdf1c3"`);
    await queryRunner.query(`DROP TABLE "calls"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_b48860677afe62cd96e1265948"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_ce6cdde016a08aee6230c42804"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_218af2d13916aa686f0aa38fe5"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_3c40bcc6d067e943b44c2e65dd"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_c7edaf5401587567318dc328cc"`);
    await queryRunner.query(`DROP TABLE "clients"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_032b09491f3615cef963ea5fe9"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_a927eecda70146bdf59674d939"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_3fc5b24ad0ffac1e28b1698d98"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_d76c6a43bdae40d4e39ddc65eb"`);
    await queryRunner.query(`DROP TABLE "employees"`);
  }
}
