import { endOfTerm } from "../../common/dates";
import { badRequest, notFound } from "../../common/http-error";
import { AppDataSource } from "../../database/data-source";
import type { Branch } from "../../database/enums";
import { PLANS, type PlanName, type Simulation, simulate, type VisitForPricing } from "./pricing";

/**
 * Contract guardian computations. Every figure comes from SQL over the imported data
 * (and the app tables), never from hardcoded values.
 */

type Row = Record<string, unknown>;

const query = <T = Row>(sql: string, params: unknown[] = []) =>
  AppDataSource.query(sql, params) as Promise<T[]>;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Proposal emailed by contrats@ for the term ending at `termEnd` (75 days before to 5 days after). */
const PROPOSAL_EMAIL = (contract: string, termEnd: string) => `
  EXISTS (
    SELECT 1 FROM emails pe
    WHERE pe.contract_id = ${contract} AND pe.category = 'proposition_renouvellement'
      AND pe.sent_at::date BETWEEN ${termEnd} - 75 AND ${termEnd} + 5
  )`;

/** Proposal sent from the app for the current term. */
const PROPOSAL_APP = (contract: string, termEnd: string) => `
  EXISTS (
    SELECT 1 FROM proposals pp
    WHERE pp.contract_id = ${contract} AND pp.status IN ('envoyee', 'signee')
      AND pp.sent_at::date >= ${termEnd} - 75
  )`;

/** Day a visit happened (Paris: start time, Lyon: visit date). */
const VISIT_DATE = "COALESCE(i.scheduled_date, i.started_at::date, i.requested_at::date)";

const OPEN_STATUSES = "('planifiee', 'en_cours', 'en_attente_piece')";

// ---------------------------------------------------------------------------
// Simulation
// ---------------------------------------------------------------------------

interface SimulationInput {
  contractId: string;
  branch: Branch;
  equipmentCount: number;
}

/**
 * Prices the 12 months of visits before the reference point of each contract:
 * the end date for a lost contract, `asOf` for an active one.
 */
const simulateContracts = async (contracts: SimulationInput[], asOf: string) => {
  if (contracts.length === 0) return new Map<string, Simulation>();
  const ids = contracts.map((c) => c.contractId);

  const visits = await query<VisitForPricing & { contractId: string }>(
    `
    WITH c AS (
      SELECT id, client_id,
        CASE WHEN status = 'actif' THEN LEAST($2::date, end_date) ELSE end_date END AS window_end
      FROM contracts WHERE id = ANY($1::uuid[])
    ),
    parts_cost AS (
      SELECT ip.intervention_id, SUM(ip.quantity * p.sale_price) AS cost
      FROM intervention_parts ip JOIN parts p ON p.id = ip.part_id
      GROUP BY ip.intervention_id
    )
    SELECT c.id AS "contractId", i.branch, i.type, i.status, i.on_site_minutes AS "onSiteMinutes",
      COALESCE(pc.cost, 0)::float AS "partsCost"
    FROM c
    JOIN interventions i ON i.client_id = c.client_id
      AND ${VISIT_DATE} > c.window_end - INTERVAL '1 year' AND ${VISIT_DATE} <= c.window_end
    LEFT JOIN parts_cost pc ON pc.intervention_id = i.id`,
    [ids, asOf],
  );

  const machines = await query<{ contractId: string; withRefrigerant: number }>(
    `SELECT contract_id AS "contractId", COUNT(*) FILTER (WHERE refrigerant_charge_kg > 0)::int AS "withRefrigerant"
     FROM equipment WHERE contract_id = ANY($1::uuid[]) GROUP BY contract_id`,
    [ids],
  );
  const refrigerantByContract = new Map(machines.map((m) => [m.contractId, m.withRefrigerant]));

  const visitsByContract = new Map<string, VisitForPricing[]>();
  for (const visit of visits) {
    visitsByContract.set(visit.contractId, [
      ...(visitsByContract.get(visit.contractId) ?? []),
      visit,
    ]);
  }

  return new Map(
    contracts.map((c) => [
      c.contractId,
      simulate(
        c.branch,
        visitsByContract.get(c.contractId) ?? [],
        c.equipmentCount,
        refrigerantByContract.get(c.contractId) ?? 0,
      ),
    ]),
  );
};

// ---------------------------------------------------------------------------
// Dashboard
// ---------------------------------------------------------------------------

export const getStats = async (asOf: string) => {
  const [lost] = await query(
    `
    SELECT COUNT(*)::int AS "count",
      COALESCE(SUM(c.annual_price), 0)::float AS "annualValue",
      COUNT(*) FILTER (WHERE c.branch = 'paris')::int AS "paris",
      COUNT(*) FILTER (WHERE c.branch = 'lyon')::int AS "lyon",
      COUNT(*) FILTER (WHERE NOT ${PROPOSAL_EMAIL("c.id", "c.end_date")})::int AS "withoutProposal",
      COUNT(*) FILTER (WHERE cl.is_active)::int AS "stillActiveInCrm",
      COUNT(*) FILTER (WHERE EXISTS (
        SELECT 1 FROM interventions i WHERE i.client_id = c.client_id AND ${VISIT_DATE} > c.end_date
      ))::int AS "stillCallingForRepairs"
    FROM contracts c JOIN clients cl ON cl.id = c.client_id
    WHERE c.status = 'echu_non_renouvele'`,
  );

  const renewal = await query<{ proposed: boolean; terms: number; renewed: number }>(
    `
    WITH terms AS (
      SELECT id, end_date AS term_end, false AS renewed FROM contracts WHERE status = 'echu_non_renouvele'
      UNION ALL
      SELECT id, last_renewal_date - 1, true FROM contracts
      WHERE status = 'actif' AND renewal = 'expresse' AND last_renewal_date IS NOT NULL
    )
    SELECT ${PROPOSAL_EMAIL("terms.id", "terms.term_end")} AS proposed,
      COUNT(*)::int AS terms, COUNT(*) FILTER (WHERE renewed)::int AS renewed
    FROM terms GROUP BY 1`,
  );
  const rate = (proposed: boolean) => {
    const row = renewal.find((r) => r.proposed === proposed);
    return {
      terms: row?.terms ?? 0,
      renewed: row?.renewed ?? 0,
      rate: row?.terms ? Math.round((row.renewed / row.terms) * 1000) / 10 : null,
    };
  };

  const lostByQuarter = await query(
    `SELECT to_char(date_trunc('quarter', end_date), 'YYYY-"T"Q') AS "quarter", COUNT(*)::int AS "count",
       SUM(annual_price)::float AS "annualValue"
     FROM contracts WHERE status = 'echu_non_renouvele' GROUP BY 1 ORDER BY 1`,
  );

  const [upcoming] = await query(
    `
    SELECT COUNT(*)::int AS "count",
      COUNT(*) FILTER (WHERE NOT ${PROPOSAL_EMAIL("c.id", "c.end_date")} AND NOT ${PROPOSAL_APP("c.id", "c.end_date")})::int AS "withoutProposal",
      COALESCE(SUM(c.annual_price), 0)::float AS "annualValue"
    FROM contracts c
    WHERE c.status = 'actif' AND c.renewal = 'expresse' AND c.end_date <= $1::date + 90`,
    [asOf],
  );

  const inbox = await query(
    `SELECT category, COUNT(*)::int AS "unanswered" FROM emails
     WHERE direction = 'inbound' AND answered = false AND category IS NOT NULL GROUP BY 1 ORDER BY 2 DESC`,
  );

  const [visitsThisWeek] = await query(
    `
    SELECT COUNT(*)::int AS "atLostContractClients"
    FROM interventions i
    WHERE i.status IN ${OPEN_STATUSES} AND i.scheduled_date BETWEEN $1::date AND $1::date + 6
      AND EXISTS (SELECT 1 FROM contracts c WHERE c.client_id = i.client_id AND c.status = 'echu_non_renouvele')
      AND NOT EXISTS (SELECT 1 FROM contracts c WHERE c.client_id = i.client_id AND c.status = 'actif')`,
    [asOf],
  );

  const proposals = await query(
    `SELECT status, COUNT(*)::int AS "count" FROM proposals GROUP BY 1`,
  );

  return {
    asOf,
    lostContracts: lost,
    renewalRate: { withProposal: rate(true), withoutProposal: rate(false) },
    lostByQuarter,
    upcomingRenewals90Days: upcoming,
    visitsNext7DaysAtLostClients: visitsThisWeek.atLostContractClients,
    unansweredInbox: inbox,
    proposals: Object.fromEntries(proposals.map((p) => [p.status, p.count])),
    sources: {
      contracts: "contrats_maintenance.csv",
      proposals:
        "courriels.jsonl (contrats@, « Renouvellement de votre contrat CT-… », 75 j avant à 5 j après l'échéance)",
      interventions: "interventions_idf.csv, interventions_lyon.csv, interventions_planifiees.csv",
    },
  };
};

// ---------------------------------------------------------------------------
// Upcoming renewals
// ---------------------------------------------------------------------------

const RISK_ORDER = { critique: 0, eleve: 1, moyen: 2, faible: 3 } as const;
type Risk = keyof typeof RISK_ORDER;

export const getUpcomingRenewals = async (asOf: string, days: number, renewal: string) => {
  const rows = await query(
    `
    SELECT c.id, c.reference, c.branch, c.tier, c.renewal, c.annual_price::float AS "annualPrice",
      c.end_date AS "endDate", (c.end_date - $1::date) AS "daysLeft",
      json_build_object('id', cl.id, 'reference', cl.reference, 'name', cl.name, 'city', cl.city) AS client,
      (SELECT MAX(e.sent_at) FROM emails e WHERE e.contract_id = c.id
        AND e.category = 'proposition_renouvellement' AND e.sent_at::date >= c.end_date - 75) AS "proposalEmailAt",
      (SELECT MAX(p.sent_at) FROM proposals p WHERE p.contract_id = c.id
        AND p.status IN ('envoyee', 'signee') AND p.sent_at::date >= c.end_date - 75) AS "proposalAppAt",
      (SELECT COUNT(*) FROM interventions i WHERE i.client_id = c.client_id AND i.type = 'preventive'
        AND i.status = 'terminee' AND ${VISIT_DATE} > c.end_date - INTERVAL '1 year' AND ${VISIT_DATE} <= $1::date
      )::int AS "preventivesDone",
      (SELECT json_build_object('id', i.id, 'reference', i.reference, 'date', i.scheduled_date, 'type', i.type)
        FROM interventions i WHERE i.client_id = c.client_id AND i.status IN ${OPEN_STATUSES}
          AND i.scheduled_date >= $1::date ORDER BY i.scheduled_date LIMIT 1) AS "nextVisit"
    FROM contracts c JOIN clients cl ON cl.id = c.client_id
    WHERE c.status = 'actif' AND c.renewal = $3 AND c.end_date <= $1::date + $2::int
    ORDER BY c.end_date`,
    [asOf, days, renewal],
  );

  const contracts = rows.map((row) => {
    const daysLeft = row.daysLeft as number;
    const proposalSent = Boolean(row.proposalEmailAt || row.proposalAppAt);
    const preventivesDue = PLANS[row.tier as PlanName].preventives;
    const preventivesLate = (row.preventivesDone as number) < preventivesDue;

    const reasons: string[] = [];
    if (daysLeft < 0) reasons.push("Échéance dépassée");
    if (!proposalSent) reasons.push("Proposition pas encore envoyée");
    if (!proposalSent && daysLeft <= 30) reasons.push("Moins d'un mois avant l'échéance");
    if (preventivesLate) reasons.push(`Préventives : ${row.preventivesDone} / ${preventivesDue}`);

    let risk: Risk = "faible";
    if (!proposalSent && daysLeft < 0) risk = "critique";
    else if (!proposalSent && (daysLeft <= 30 || preventivesLate)) risk = "eleve";
    else if (!proposalSent || preventivesLate) risk = "moyen";

    return { ...row, daysLeft, proposalSent, preventivesDue, preventivesLate, risk, reasons };
  });

  contracts.sort(
    (a, b) =>
      RISK_ORDER[a.risk] - RISK_ORDER[b.risk] || (a.daysLeft as number) - (b.daysLeft as number),
  );

  const byRisk = Object.fromEntries(
    Object.keys(RISK_ORDER).map((risk) => [risk, contracts.filter((c) => c.risk === risk).length]),
  );
  return { asOf, days, renewal, total: contracts.length, byRisk, data: contracts };
};

// ---------------------------------------------------------------------------
// Lost contracts
// ---------------------------------------------------------------------------

export const getLostContracts = async (asOf: string) => {
  const rows = await query(
    `
    SELECT c.id, c.reference, c.branch, c.tier, c.annual_price::float AS "annualPrice",
      c.equipment_count AS "equipmentCount", c.end_date AS "endDate", ($1::date - c.end_date) AS "daysSinceEnd",
      json_build_object('id', cl.id, 'reference', cl.reference, 'name', cl.name, 'city', cl.city,
        'activeInCrm', cl.is_active) AS client,
      ${PROPOSAL_EMAIL("c.id", "c.end_date")} AS "proposalWasSent",
      (SELECT json_build_object('count', COUNT(*), 'lastAt', MAX(e.sent_at), 'unanswered', COUNT(*) FILTER (WHERE NOT e.answered))
        FROM emails e WHERE e.client_id = c.client_id AND e.direction = 'inbound'
          AND e.category = 'plus_sous_contrat') AS "wrote",
      (SELECT COUNT(*) FROM interventions i WHERE i.client_id = c.client_id
        AND i.status = 'terminee' AND ${VISIT_DATE} > c.end_date)::int AS "interventionsSinceEnd",
      (SELECT json_build_object('id', i.id, 'reference', i.reference, 'date', i.scheduled_date,
          'timeSlot', i.time_slot, 'type', i.type,
          'technician', (SELECT e.first_name || ' ' || e.last_name FROM employees e WHERE e.id = i.technician_id))
        FROM interventions i WHERE i.client_id = c.client_id AND i.status IN ${OPEN_STATUSES}
          AND i.scheduled_date >= $1::date ORDER BY i.scheduled_date LIMIT 1) AS "nextVisit"
    FROM contracts c JOIN clients cl ON cl.id = c.client_id
    WHERE c.status = 'echu_non_renouvele'`,
    [asOf],
  );

  const simulations = await simulateContracts(
    rows.map((r) => ({
      contractId: r.id as string,
      branch: r.branch as Branch,
      equipmentCount: r.equipmentCount as number,
    })),
    asOf,
  );

  const data = rows
    .map((row) => {
      const simulation = simulations.get(row.id as string) as Simulation;
      const wrote = row.wrote as { count: number; unanswered: number };
      return {
        ...row,
        annualPrice: row.annualPrice as number,
        argument: simulation.argument,
        payPerVisit: simulation.payPerVisit,
        cheapestPlanPrice: simulation.plans[simulation.cheapestPlan],
        // Win-back order: clients who wrote, then clients visited soon, then biggest contracts.
        priority: (wrote.unanswered > 0 ? 2 : 0) + (row.nextVisit ? 1 : 0),
      };
    })
    .sort(
      (a, b) => b.priority - a.priority || (b.annualPrice as number) - (a.annualPrice as number),
    );

  return {
    asOf,
    total: data.length,
    annualValue: data.reduce((sum, c) => sum + (c.annualPrice as number), 0),
    cheaperWithContract: data.filter((c) => c.argument.type === "economie").length,
    data,
  };
};

// ---------------------------------------------------------------------------
// Contract card
// ---------------------------------------------------------------------------

export const getContractCard = async (ref: string, asOf: string) => {
  const [contract] = await query(
    `SELECT c.*, c.annual_price::float AS annual_price FROM contracts c
     WHERE ${UUID.test(ref) ? "c.id = $1::uuid" : "c.reference = $1"}`,
    [ref],
  );
  if (!contract) throw notFound(`Contract ${ref} not found`);
  const contractId = contract.id as string;
  const clientId = contract.client_id as string;
  const isActive = contract.status === "actif";
  const windowEnd = isActive ? asOf : (contract.end_date as string);

  const [[client], equipment, visits, invoices, emails, proposals, activities, nextVisits] =
    await Promise.all([
      query(
        `SELECT cl.*, json_build_object('id', e.id, 'name', e.first_name || ' ' || e.last_name) AS sales_rep
         FROM clients cl LEFT JOIN employees e ON e.id = cl.sales_rep_id WHERE cl.id = $1`,
        [clientId],
      ),
      query(
        `SELECT id, reference, type, brand, model, location, refrigerant, refrigerant_charge_kg::float,
           last_leak_check_on FROM equipment WHERE contract_id = $1 ORDER BY reference`,
        [contractId],
      ),
      query(
        `SELECT i.id, i.reference, i.type, i.status, i.outcome, ${VISIT_DATE} AS date, i.reported_symptom,
           i.report, i.on_site_minutes, i.equipment_label,
           (SELECT e.first_name || ' ' || e.last_name FROM employees e WHERE e.id = i.technician_id) AS technician,
           (SELECT eq.reference || ' · ' || eq.type FROM equipment eq WHERE eq.id = i.equipment_id) AS machine
         FROM interventions i
         WHERE i.client_id = $1 AND ${VISIT_DATE} > $2::date - INTERVAL '1 year' AND ${VISIT_DATE} <= $2::date
         ORDER BY date DESC`,
        [clientId, windowEnd],
      ),
      query(
        `SELECT id, reference, category, issued_on, amount_excl_vat::float, paid_on, reminder_count
         FROM invoices WHERE client_id = $1 AND issued_on > $2::date - INTERVAL '1 year' AND issued_on <= $2::date
         ORDER BY issued_on DESC`,
        [clientId, windowEnd],
      ),
      query(
        `SELECT id, reference, mailbox, direction, sent_at, subject, body, category, answered
         FROM emails WHERE client_id = $1 OR contract_id = $2 ORDER BY sent_at DESC LIMIT 30`,
        [clientId, contractId],
      ),
      query(`SELECT * FROM proposals WHERE contract_id = $1 ORDER BY created_at DESC`, [
        contractId,
      ]),
      query(
        `SELECT * FROM activities WHERE contract_id = $1 OR client_id = $2 ORDER BY created_at DESC LIMIT 30`,
        [contractId, clientId],
      ),
      query(
        `SELECT i.id, i.reference, i.scheduled_date, i.time_slot, i.type, i.status, i.dispatch_notes,
           (SELECT e.first_name || ' ' || e.last_name FROM employees e WHERE e.id = i.technician_id) AS technician
         FROM interventions i WHERE i.client_id = $1 AND i.status IN ${OPEN_STATUSES}
         ORDER BY i.scheduled_date`,
        [clientId],
      ),
    ]);

  const simulation = (
    await simulateContracts(
      [
        {
          contractId,
          branch: contract.branch as Branch,
          equipmentCount: contract.equipment_count as number,
        },
      ],
      asOf,
    )
  ).get(contractId) as Simulation;

  const termEnd = contract.end_date as string;
  const [renewal] = await query(
    `SELECT ${PROPOSAL_EMAIL("$1::uuid", "$2::date")} AS "emailSent", ${PROPOSAL_APP("$1::uuid", "$2::date")} AS "appSent"`,
    [contractId, termEnd],
  );
  const preventivesDue = PLANS[contract.tier as PlanName].preventives;
  const preventivesDone = visits.filter(
    (v) => v.type === "preventive" && v.status === "terminee",
  ).length;

  return {
    asOf,
    contract,
    client,
    status: {
      endDate: termEnd,
      daysLeft: Math.round((Date.parse(termEnd) - Date.parse(asOf)) / 86_400_000),
      proposalSent: Boolean(renewal.emailSent || renewal.appSent),
      preventivesDue,
      preventivesDone,
      preventivesLate: preventivesDone < preventivesDue,
      breakdowns12Months: visits.filter((v) => v.type === "depannage").length,
    },
    simulation,
    equipment,
    visits,
    nextVisits,
    invoices,
    emails,
    proposals,
    activities,
    sources: {
      window: `12 mois jusqu'au ${windowEnd}`,
      contract: "contrats_maintenance.csv",
      equipment: "parc_equipements.csv (contrat_id)",
      visits: "interventions_idf.csv / interventions_lyon.csv",
      ...simulation.sources,
    },
  };
};

// ---------------------------------------------------------------------------
// Inbox
// ---------------------------------------------------------------------------

const INBOX_CATEGORIES = ["plus_sous_contrat", "contestation_facture", "demande_contrat"];

export const getInbox = async (category: string | undefined, page: number, limit: number) => {
  const categories = category ? category.split(",") : INBOX_CATEGORIES;
  const params = [categories, limit, (page - 1) * limit];

  const rows = await query(
    `
    SELECT e.id, e.reference, e.mailbox, e.sent_at AS "sentAt", e.from_address AS "from", e.subject, e.body,
      e.category, e.thread_key AS "threadKey",
      json_build_object('id', cl.id, 'reference', cl.reference, 'name', cl.name, 'branch', cl.branch) AS client,
      (SELECT json_build_object('id', c.id, 'reference', c.reference, 'tier', c.tier, 'status', c.status,
          'endDate', c.end_date)
        FROM contracts c WHERE c.client_id = e.client_id ORDER BY c.end_date DESC NULLS FIRST LIMIT 1) AS "latestContract",
      (SELECT json_build_object('reference', inv.reference, 'issuedOn', inv.issued_on,
          'amount', inv.amount_excl_vat, 'category', inv.category,
          'coveredBy', (SELECT json_build_object('reference', c.reference, 'tier', c.tier) FROM contracts c
            WHERE c.client_id = inv.client_id AND c.start_date <= inv.issued_on AND c.end_date >= inv.issued_on
            ORDER BY c.start_date DESC LIMIT 1))
        FROM invoices inv WHERE inv.reference = substring(e.subject from '(FA\\d{4}-\\d+|LY-F\\d{4}-\\d+)')) AS invoice,
      COUNT(*) OVER () AS total
    FROM emails e JOIN clients cl ON cl.id = e.client_id
    WHERE e.direction = 'inbound' AND e.answered = false AND e.category = ANY($1)
      AND NOT EXISTS (SELECT 1 FROM activities a WHERE a.email_id = e.id AND a.kind = 'email_triage')
    ORDER BY e.sent_at DESC
    LIMIT $2 OFFSET $3`,
    params,
  );

  const data = rows.map(({ total: _, ...row }) => ({ ...row, verdict: verdictFor(row) }));
  const total = rows.length > 0 ? Number(rows[0].total) : 0;
  return { data, meta: { total, page, limit, pages: Math.ceil(total / limit) } };
};

type InboxRow = Row & {
  latestContract?: { reference: string; tier: string; status: string; endDate: string } | null;
  invoice?: {
    reference: string;
    issuedOn: string;
    coveredBy: { reference: string; tier: string } | null;
  } | null;
};

const verdictFor = (row: InboxRow): { action: string; detail: string } => {
  const contract = row.latestContract;
  switch (row.category) {
    case "plus_sous_contrat":
      if (contract?.status === "echu_non_renouvele")
        return {
          action: "proposer_renouvellement",
          detail: `Contrat ${contract.reference} (${contract.tier}) échu le ${contract.endDate} sans renouvellement.`,
        };
      if (contract?.status === "actif")
        return {
          action: "rassurer",
          detail: `Le client est sous contrat ${contract.reference} jusqu'au ${contract.endDate}.`,
        };
      return { action: "proposer_contrat", detail: "Aucun contrat actif : proposer une formule." };
    case "contestation_facture":
      if (!row.invoice) return { action: "verifier", detail: "Facture citée introuvable." };
      return row.invoice.coveredBy
        ? {
            action: "avoir_probable",
            detail: `Facture ${row.invoice.reference} du ${row.invoice.issuedOn} : le client était sous contrat ${row.invoice.coveredBy.reference} (${row.invoice.coveredBy.tier}).`,
          }
        : {
            action: "contestation_non_fondee",
            detail: `Facture ${row.invoice.reference} du ${row.invoice.issuedOn} : aucun contrat ne couvrait cette date.`,
          };
    case "demande_contrat":
      return {
        action: "preparer_proposition",
        detail: "Le client demande un contrat de maintenance.",
      };
    default:
      return { action: "repondre", detail: "Message sans réponse." };
  }
};

// ---------------------------------------------------------------------------
// Signature
// ---------------------------------------------------------------------------

/** Client signs a proposal: the contract is active again for a new yearly term starting today. */
export const signProposal = async (proposalId: string) => {
  if (!UUID.test(proposalId)) throw badRequest("Invalid proposal id");
  return AppDataSource.transaction(async (manager) => {
    const [proposal] = await manager.query(`SELECT * FROM proposals WHERE id = $1 FOR UPDATE`, [
      proposalId,
    ]);
    if (!proposal) throw notFound("Proposal not found");
    if (proposal.status === "signee") throw badRequest("Proposal already signed");

    const today = new Date().toISOString().slice(0, 10);
    await manager.query(
      `UPDATE proposals SET status = 'signee', signed_at = now(), sent_at = COALESCE(sent_at, now()), updated_at = now()
       WHERE id = $1`,
      [proposalId],
    );
    await manager.query(
      `UPDATE contracts SET status = 'actif', tier = $2, annual_price = COALESCE($3, annual_price),
         last_renewal_date = $4, end_date = $5, updated_at = now()
       WHERE id = $1`,
      [proposal.contract_id, proposal.tier, proposal.annual_price, today, endOfTerm(today)],
    );
    await manager.query(
      `INSERT INTO activities (kind, text, data, client_id, contract_id) VALUES ('proposal_signed', $1, $2, $3, $4)`,
      [
        `Proposition signée (${proposal.tier})`,
        { proposalId },
        proposal.client_id,
        proposal.contract_id,
      ],
    );
    const [contract] = await manager.query(`SELECT * FROM contracts WHERE id = $1`, [
      proposal.contract_id,
    ]);
    return { proposalId, contract };
  });
};
