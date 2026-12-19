/** Shapes of the /brain routes (computed views) and of the proposals table. Dates are ISO strings. */

import type { Branch, ContractTier } from "./types";

export type Risk = "critique" | "eleve" | "moyen" | "faible";

interface ClientRef {
  id: string;
  reference: string | null;
  name: string;
  city: string | null;
}

/** GET /brain/echeances: active express contracts reaching their end date. */
export interface Renewal {
  id: string;
  reference: string;
  branch: Branch;
  tier: ContractTier;
  annualPrice: number;
  endDate: string;
  daysLeft: number;
  client: ClientRef;
  /** A proposal went out for this term (by email or from the app). */
  proposalSent: boolean;
  preventivesDone: number;
  preventivesDue: number;
  risk: Risk;
  reasons: string[];
}

export interface RenewalsResponse {
  asOf: string;
  total: number;
  byRisk: Record<Risk, number>;
  data: Renewal[];
}

/** GET /brain/perdus: expired contracts that were not renewed. */
export interface LostContract {
  id: string;
  reference: string;
  branch: Branch;
  tier: ContractTier;
  annualPrice: number;
  endDate: string;
  daysSinceEnd: number;
  client: ClientRef;
}

export interface LostContractsResponse {
  asOf: string;
  total: number;
  data: LostContract[];
}

/** GET /brain/contracts/:ref. Contract and client are raw rows (snake_case). */
export interface ContractCard {
  asOf: string;
  contract: {
    id: string;
    reference: string;
    client_id: string;
    tier: ContractTier;
    renewal: "expresse" | "tacite";
    annual_price: number;
    equipment_count: number;
    end_date: string;
    status: "actif" | "echu_non_renouvele" | "resilie";
  };
  client: {
    id: string;
    reference: string;
    name: string;
    city: string | null;
    contact_name: string | null;
    email: string | null;
  };
  status: {
    endDate: string;
    daysLeft: number;
    proposalSent: boolean;
    preventivesDue: number;
    preventivesDone: number;
    breakdowns12Months: number;
  };
  simulation: {
    payPerVisit: number;
    plans: Record<ContractTier, number>;
    argument:
      | { type: "economie"; plan: ContractTier; saving: number }
      | { type: "service"; plan: ContractTier; extraCost: number; reasons: string[] };
    basis: { visits: number; machines: number; leakChecksRequired: number; leakChecksDone: number };
  };
  nextVisits: { scheduled_date: string | null }[];
  sources: Record<string, string>;
}

/** A figure the email may quote, with where it comes from. */
export type FactKind = "montant" | "nombre" | "date" | "texte";

export interface Fact {
  label: string;
  /** Number for montant/nombre, "YYYY-MM-DD" for date, plain text otherwise. */
  value: number | string;
  kind: FactKind;
  source: string;
}

/** Facts keyed by a stable id (annualPrice, endDate…): stored as is in proposals.facts. */
export type Facts = Record<string, Fact>;

export type ProposalStatus = "brouillon" | "validee" | "envoyee" | "signee" | "refusee";

/** Row of the proposals table (generic CRUD /proposals). */
export interface Proposal {
  id: string;
  contractId: string;
  clientId: string;
  status: ProposalStatus;
  tier: ContractTier;
  annualPrice: number | null;
  subject: string | null;
  body: string | null;
  facts: Facts;
  validatedAt: string | null;
  sentAt: string | null;
  createdAt: string;
}

/** Body of POST /proposals and PATCH /proposals/:id. */
export type ProposalChanges = Partial<
  Pick<
    Proposal,
    | "contractId"
    | "clientId"
    | "status"
    | "tier"
    | "annualPrice"
    | "subject"
    | "body"
    | "facts"
    | "validatedAt"
  >
>;
