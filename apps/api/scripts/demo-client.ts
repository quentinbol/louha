/**
 * Demo client whose emails reach a real mailbox: several contracts ending soon or just ended,
 * late preventive visits, breakdowns, unpaid invoices and an unanswered message.
 *
 * Usage: bun scripts/demo-client.ts <email> <contact name>   creates it, or starts it again
 *        bun scripts/demo-client.ts --remove                  deletes it and all it has
 *
 * Emails only reach <email> if EMAIL_LIVE_RECIPIENTS lists it (see modules/outbound/recipients.ts).
 */
import type { EntityManager } from "typeorm";
import { addDays } from "../src/common/paris-time";
import { env } from "../src/config/env";
import { AppDataSource } from "../src/database/data-source";
import { Client, Contract, Equipment, Intervention, Invoice } from "../src/database/entities";
import { PLANS } from "../src/modules/brain/pricing";

const CLIENT = "CLI-DEMO";
const day = (offset: number) => addDays(env.REFERENCE_DATE, offset);

/** One contract per site of the group. `ends`: days from the reference date. */
const CONTRACTS = [
  { ref: "CT-DEMO-01", tier: "premium", machines: 3, ends: -3, site: "cuisine centrale" },
  { ref: "CT-DEMO-02", tier: "confort", machines: 2, ends: -1, site: "bar" },
  { ref: "CT-DEMO-03", tier: "confort", machines: 3, ends: 9, site: "salle du bas" },
  { ref: "CT-DEMO-04", tier: "premium", machines: 2, ends: 19, site: "laboratoire" },
  { ref: "CT-DEMO-05", tier: "confort", machines: 2, ends: 41, site: "terrasse" },
  { ref: "CT-DEMO-06", tier: "essentiel", machines: 2, ends: 68, site: "réserve" },
] as const;

const MACHINES = [
  { type: "Chambre froide positive", brand: "Inoxa", refrigerant: "R404A", charge: 4.35 },
  { type: "Chambre froide négative", brand: "Polarys", refrigerant: "R404A", charge: 5.4 },
  { type: "Cellule de refroidissement", brand: "Glacéo", refrigerant: "R404A", charge: 2.9 },
];

const BREAKDOWNS = [
  {
    ago: 24,
    symptom: "Chambre froide à 9 °C au lieu de 3, marchandise à déplacer",
    report: "Ventilateur d'évaporateur bloqué par le givre. Dégivrage et remise en service.",
  },
  {
    ago: 97,
    symptom: "La cellule ne descend plus en température",
    report: "Condenseur très encrassé, nettoyage fait. Entretien préventif à prévoir.",
  },
  {
    ago: 188,
    symptom: "Alarme haute température chambre négative",
    report: "Joint de porte usé, remplacé. Température revenue à -18 °C.",
  },
];

const remove = async (manager: EntityManager) => {
  const [client] = await manager.query(`SELECT id FROM clients WHERE reference = $1`, [CLIENT]);
  if (!client) return false;
  // Children first: emails, invoices and visits would otherwise stay without their client.
  for (const table of ["tasks", "activities", "proposals", "emails", "invoices", "interventions"]) {
    await manager.query(`DELETE FROM ${table} WHERE client_id = $1`, [client.id]);
  }
  for (const table of ["equipment", "contracts"]) {
    await manager.query(`DELETE FROM ${table} WHERE client_id = $1`, [client.id]);
  }
  await manager.query(`DELETE FROM clients WHERE id = $1`, [client.id]);
  return true;
};

const create = async (manager: EntityManager, email: string, contactName: string) => {
  const client = await manager.save(
    manager.create(Client, {
      reference: CLIENT,
      branch: "paris",
      name: "Brasserie du Grand Comptoir",
      segment: "Restaurant",
      address: "18 rue de la République",
      postalCode: "75011",
      city: "Paris",
      contactName,
      email,
      isActive: true,
      customerSince: "2016-04-11",
    }),
  );
  const [technician] = await manager.query(
    `SELECT technician_id AS id FROM interventions WHERE branch = 'paris' AND technician_id IS NOT NULL
     GROUP BY 1 ORDER BY COUNT(*) DESC, 1 LIMIT 1`,
  );
  const visit = { branch: "paris", clientId: client.id, technicianId: technician?.id } as const;

  const contracts: Contract[] = [];
  const machines: Equipment[] = [];
  for (const { ref, tier, machines: count, ends, site } of CONTRACTS) {
    const { base, perMachine } = PLANS[tier];
    const contract = await manager.save(
      manager.create(Contract, {
        reference: ref,
        clientId: client.id,
        branch: "paris",
        tier,
        renewal: "expresse",
        status: "actif",
        annualPrice: base + perMachine * count,
        equipmentCount: count,
        startDate: day(ends - 729),
        lastRenewalDate: day(ends - 364),
        endDate: day(ends),
      }),
    );
    contracts.push(contract);
    for (const [i, machine] of MACHINES.slice(0, count).entries()) {
      machines.push(
        await manager.save(
          manager.create(Equipment, {
            reference: `EQ-DEMO-${ref.slice(-2)}${i + 1}`,
            clientId: client.id,
            contractId: contract.id,
            type: machine.type,
            brand: machine.brand,
            refrigerant: machine.refrigerant,
            refrigerantChargeKg: machine.charge,
            commissionedOn: "2017-03-15",
            soldByBrevane: true,
            location: site,
            lastLeakCheckOn: day(-430), // the yearly check is late too
          }),
        ),
      );
    }
  }

  // Last preventive visit more than a year ago: every contract shows its visits as late.
  await manager.save([
    manager.create(Intervention, {
      ...visit,
      reference: "INT-DEMO-01",
      contractId: contracts[0].id,
      type: "preventive",
      status: "terminee",
      outcome: "resolu",
      scheduledDate: day(-410),
      onSiteMinutes: 110,
      travelMinutes: 35,
      report: "Maintenance préventive contrat. RAS.",
    }),
    manager.create(Intervention, {
      ...visit,
      reference: "INT-DEMO-02",
      contractId: contracts[0].id,
      type: "preventive",
      status: "annulee",
      scheduledDate: day(-62),
      report: "Visite annulée faute de technicien disponible, à replanifier.",
    }),
    ...BREAKDOWNS.map(({ ago, symptom, report }, i) =>
      manager.create(Intervention, {
        ...visit,
        reference: `INT-DEMO-1${i + 1}`,
        contractId: contracts[0].id,
        equipmentId: machines[i].id,
        type: "depannage",
        status: "terminee",
        outcome: "resolu",
        priority: "P1",
        channel: "telephone",
        scheduledDate: day(-ago),
        reportedSymptom: symptom,
        report,
        onSiteMinutes: 95,
        travelMinutes: 40,
        equipmentCount: 1,
      }),
    ),
  ]);

  await manager.save(
    [
      { reference: "FA-DEMO-01", amount: contracts[1].annualPrice, ago: 120, reminders: 3 },
      { reference: "FA-DEMO-02", amount: contracts[2].annualPrice, ago: 75, reminders: 2 },
    ].map(({ reference, amount, ago, reminders }, i) =>
      manager.create(Invoice, {
        reference,
        branch: "paris",
        clientId: client.id,
        contractId: contracts[i + 1].id,
        category: "contrat",
        issuedOn: day(-ago),
        dueOn: day(-ago + 30),
        amountExclVat: amount,
        vatAmount: Math.round(amount * 20) / 100,
        amountInclVat: Math.round(amount * 120) / 100,
        reminderCount: reminders,
      }),
    ),
  );

  // SQL literal for sent_at: Paris wall time, which a JS Date would shift.
  await manager.query(
    `INSERT INTO emails (reference, thread_key, mailbox, direction, sent_at, from_address, to_address,
       subject, body, client_id, contract_id, category, answered)
     VALUES ('M-DEMO-01', 'M-DEMO-01', 'contrats@brevane-fc.fr', 'inbound', $1::timestamp, $2,
       'contrats@brevane-fc.fr', 'Renouvellement de nos contrats ?', $3, $4, $5, 'demande_contrat', false)`,
    [
      `${day(-1)} 09:12:00`,
      email,
      `Bonjour,\n\nPlusieurs de nos contrats de maintenance arrivent à échéance et nous n'avons rien reçu. La visite préventive d'octobre n'a pas eu lieu non plus.\n\nPouvez-vous nous envoyer votre proposition ?\n\nMerci,\n${contactName}`,
      client.id,
      contracts[0].id,
    ],
  );
  return contracts;
};

const args = process.argv.slice(2);
const removing = args[0] === "--remove";
const [email, ...nameParts] = args;
const contactName = nameParts.join(" ").trim();
if (!removing && (!email?.includes("@") || !contactName)) {
  console.error("Usage: bun scripts/demo-client.ts <email> <contact name> | --remove");
  process.exit(1);
}

// The API runs the migrations when it starts, not this script.
AppDataSource.setOptions({ logging: ["error"], migrationsRun: false });
await AppDataSource.initialize();
try {
  await AppDataSource.transaction(async (manager) => {
    const existed = await remove(manager);
    if (removing) {
      console.log(existed ? `${CLIENT} removed.` : `${CLIENT} does not exist.`);
      return;
    }
    const contracts = await create(manager, email.trim().toLowerCase(), contactName);
    console.log(`${CLIENT} ${existed ? "reset" : "created"}:`);
    for (const c of contracts) console.log(`  ${c.reference}  ${c.tier}  ends ${c.endDate}`);
  });
} finally {
  await AppDataSource.destroy();
}
