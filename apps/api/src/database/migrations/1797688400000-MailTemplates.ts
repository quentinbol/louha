import type { MigrationInterface, QueryRunner } from "typeorm";

const SIGNATURE = "\n\nCordialement,\n{{ sender_name }}";

/** Starter templates, one per case seen in the data. The team edits or deletes them. */
const STARTERS = [
  {
    name: "Renouvellement avant l'échéance",
    subject: "Renouvellement de votre contrat {{ contract_reference }}",
    body: `Bonjour {{ contact_name }},

Votre contrat de maintenance {{ contract_reference }} (formule {{ current_plan }}) arrive à échéance le {{ end_date }}. Il n'est reconduit que si vous acceptez la proposition de renouvellement.

Machines couvertes : {{ equipment_count }}. Pannes traitées sur les 12 derniers mois : {{ breakdowns_12_months }}. Le renouvellement se fait aux mêmes conditions : {{ current_price }} HT par an.

Pour l'accepter, il vous suffit de répondre à cet email.${SIGNATURE}`,
  },
  {
    name: "Contrat échu : reprise",
    subject: "Votre contrat {{ contract_reference }} a pris fin",
    body: `Bonjour {{ contact_name }},

Votre contrat de maintenance {{ contract_reference }} (formule {{ current_plan }}) a pris fin le {{ end_date }}, sans renouvellement. Depuis, chaque intervention vous est facturée à l'unité et vos visites préventives ne sont plus planifiées.

Sur les 12 derniers mois, vos interventions représentent {{ cost_without_contract }} HT sans contrat.

Nous pouvons réactiver votre contrat : répondez simplement à cet email.${SIGNATURE}`,
  },
  {
    name: "Visites préventives à planifier",
    subject: "Vos visites préventives, contrat {{ contract_reference }}",
    body: `Bonjour {{ contact_name }},

Votre contrat de maintenance {{ contract_reference }} (formule {{ current_plan }}) prévoit {{ preventive_visits }} visites préventives par an. Visites faites sur les 12 derniers mois : {{ preventives_done }}.

Nous souhaitons planifier les prochaines avec vous. Répondez à cet email avec les créneaux qui vous conviennent.${SIGNATURE}`,
  },
  {
    name: "Réponse à une contestation de facture",
    subject: "Votre facture, contrat {{ contract_reference }}",
    body: `Bonjour {{ contact_name }},

Nous avons bien reçu votre message au sujet de votre facture. Nous la vérifions au regard de votre contrat de maintenance {{ contract_reference }} (formule {{ current_plan }}) et revenons vers vous dès que possible.

Si une intervention couverte par votre contrat vous a été facturée, nous vous ferons un avoir.${SIGNATURE}`,
  },
];

export class MailTemplates1797688400000 implements MigrationInterface {
  name = "MailTemplates1797688400000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "mail_templates" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "name" character varying(80) NOT NULL, "subject" character varying(300) NOT NULL, "body" text NOT NULL, CONSTRAINT "PK_mail_templates_id" PRIMARY KEY ("id"))`,
    );
    for (const { name, subject, body } of STARTERS)
      await queryRunner.query(
        `INSERT INTO "mail_templates" ("name", "subject", "body") VALUES ($1, $2, $3)`,
        [name, subject, body],
      );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "mail_templates"`);
  }
}
