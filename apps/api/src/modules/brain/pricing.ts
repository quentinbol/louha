import type { Branch } from "../../database/enums";

/**
 * Prices and plan rules from the company documents:
 *   - documents/grille_tarifaire_2026.md   (out-of-contract rate card)
 *   - documents/conditions_contrats_2026.md (plans)
 */
export const RATE_CARD: Record<Branch, { travel: number; hourly: number; leakCheck: number }> = {
  paris: { travel: 79, hourly: 92, leakCheck: 145 },
  lyon: { travel: 69, hourly: 86, leakCheck: 135 },
};

export const PLANS = {
  essentiel: {
    base: 480,
    perMachine: 60,
    preventives: 1,
    labor: false,
    parts: false,
    responseTime: "48 h ouvrées",
  },
  confort: {
    base: 890,
    perMachine: 110,
    preventives: 2,
    labor: true,
    parts: false,
    responseTime: "24 h ouvrées",
  },
  premium: {
    base: 1450,
    perMachine: 190,
    preventives: 2,
    labor: true,
    parts: true,
    responseTime: "4 h (P1)",
  },
} as const;

export type PlanName = keyof typeof PLANS;
export const PLAN_NAMES = Object.keys(PLANS) as PlanName[];

export const SOURCES = {
  rateCard: "documents/grille_tarifaire_2026.md",
  plans: "documents/conditions_contrats_2026.md",
  interventions: "interventions (12 mois), pieces_utilisees × catalogue_pieces (prix de vente)",
  machines: "parc_equipements (charge de fluide connue)",
} as const;

export interface VisitForPricing {
  branch: Branch;
  type: string;
  status: string;
  onSiteMinutes: number | null;
  partsCost: number;
}

export interface Simulation {
  /** 12 months priced as out-of-contract service calls. */
  payPerVisit: number;
  /** Annual cost of each plan: list price + what the plan does not cover. */
  plans: Record<PlanName, number>;
  cheapestPlan: PlanName;
  argument:
    | { type: "economie"; plan: PlanName; saving: number }
    | { type: "service"; plan: PlanName; extraCost: number; reasons: string[] };
  basis: {
    visits: number;
    machines: number;
    leakChecksRequired: number;
    leakChecksDone: number;
    assumptions: string[];
  };
  sources: typeof SOURCES;
}

const round = (value: number) => Math.round(value * 100) / 100;

/** Labor billed per started half-hour, one-hour minimum. Unknown duration = 1 h. */
const laborHours = (minutes: number | null) =>
  minutes === null ? 1 : Math.max(1, Math.ceil(minutes / 30) / 2);

/**
 * Compares, over the last 12 months of visits, what the client paid (or would pay) without contract
 * with each plan. Installation and pre-quote visits are excluded (same price with or without contract).
 */
export const simulate = (
  branch: Branch,
  visits: VisitForPricing[],
  machines: number,
  machinesWithRefrigerant: number,
): Simulation => {
  const rates = RATE_CARD[branch];
  const billable = visits.filter(
    (v) =>
      ["terminee", "client_absent"].includes(v.status) &&
      !["installation", "visite_devis"].includes(v.type),
  );

  let payPerVisit = 0;
  const planExtras: Record<PlanName, number> = { essentiel: 0, confort: 0, premium: 0 };
  let leakChecksDone = 0;

  for (const visit of billable) {
    if (visit.status === "client_absent") {
      payPerVisit += rates.travel; // contract customers pay nothing
      continue;
    }
    if (visit.type === "controle_etancheite") {
      leakChecksDone += 1;
      payPerVisit += rates.leakCheck; // included in every plan
      continue;
    }
    const travel = visit.type === "revisite" ? 0 : rates.travel; // return travel is never billed
    const labor = laborHours(visit.onSiteMinutes) * rates.hourly;
    payPerVisit += travel + labor + visit.partsCost;

    if (visit.type === "preventive") continue; // included in every plan
    for (const plan of PLAN_NAMES) {
      if (!PLANS[plan].labor) planExtras[plan] += labor;
      if (!PLANS[plan].parts) planExtras[plan] += visit.partsCost;
    }
  }

  // Regulatory leak checks are mandatory: count the missing ones out of contract.
  const leakChecksRequired = machinesWithRefrigerant;
  payPerVisit += Math.max(0, leakChecksRequired - leakChecksDone) * rates.leakCheck;

  const plans = Object.fromEntries(
    PLAN_NAMES.map((plan) => [
      plan,
      round(PLANS[plan].base + PLANS[plan].perMachine * machines + planExtras[plan]),
    ]),
  ) as Record<PlanName, number>;
  const cheapestPlan = PLAN_NAMES.reduce((best, plan) => (plans[plan] < plans[best] ? plan : best));
  payPerVisit = round(payPerVisit);

  const argument: Simulation["argument"] =
    plans[cheapestPlan] < payPerVisit
      ? { type: "economie", plan: cheapestPlan, saving: round(payPerVisit - plans[cheapestPlan]) }
      : {
          type: "service",
          plan: cheapestPlan,
          extraCost: round(plans[cheapestPlan] - payPerVisit),
          reasons: [
            `Délai d'intervention garanti : ${PLANS[cheapestPlan].responseTime}`,
            `${PLANS[cheapestPlan].preventives} visite(s) préventive(s) par an pour éviter les pannes`,
            "Contrôle d'étanchéité F-gas obligatoire inclus",
            "Déplacement inclus, aucun frais si absent au rendez-vous",
          ],
        };

  return {
    payPerVisit,
    plans,
    cheapestPlan,
    argument,
    basis: {
      visits: billable.length,
      machines,
      leakChecksRequired,
      leakChecksDone,
      assumptions: [
        "Main d'œuvre à la demi-heure entamée, 1 h minimum ; durée inconnue = 1 h",
        "Pièces au prix de vente catalogue",
        "Prix des formules au tarif public 2026 (hors remise commerciale)",
        "Contrôle F-gas compté pour chaque machine dont la charge de fluide est connue",
        "Installations et visites de devis exclues (même prix avec ou sans contrat)",
      ],
    },
    sources: SOURCES,
  };
};
