import type { Branch, ContractTier } from "./types";

/** GET /brain/stats, the fields the dashboard reads. */
export interface DashboardStats {
  asOf: string;
  lostContracts: {
    count: number;
    annualValue: number;
    /** Lost contracts whose client still had a visit after the end date. */
    stillCallingForRepairs: number;
  };
  renewalRate: { withProposal: RenewalRate; withoutProposal: RenewalRate };
  upcomingRenewals90Days: { count: number; withoutProposal: number; annualValue: number };
  sources: { contracts: string; proposals: string };
}

export interface RenewalRate {
  terms: number;
  renewed: number;
  /** Percentage with one decimal, null when there is no term. */
  rate: number | null;
}

export type RenewalRisk = "critique" | "eleve" | "moyen" | "faible";

/** One active contract reaching its end date (GET /brain/echeances). */
export interface UpcomingRenewal {
  id: string;
  reference: string;
  branch: Branch;
  tier: ContractTier;
  annualPrice: number;
  endDate: string;
  /** Negative once the end date is past. */
  daysLeft: number;
  client: { id: string; reference: string; name: string; city: string | null };
  proposalSent: boolean;
  preventivesDone: number;
  preventivesDue: number;
  preventivesLate: boolean;
  risk: RenewalRisk;
  reasons: string[];
}

/** Sorted by risk, then by end date. */
export interface UpcomingRenewals {
  asOf: string;
  total: number;
  data: UpcomingRenewal[];
}
