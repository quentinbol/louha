import type { RenewalRisk, UpcomingRenewal } from "@/lib/api/dashboard-types";
import type { Tone } from "@/lib/domain/tone";

/** Express renewal needs the proposal at least a month before the end date. */
const PROPOSAL_NOTICE_DAYS = 30;

export const RISK: Record<RenewalRisk, { label: string; tone: Tone }> = {
  critique: { label: "Critique", tone: "danger" },
  eleve: { label: "Élevé", tone: "warning" },
  moyen: { label: "Moyen", tone: "neutral" },
  faible: { label: "Faible", tone: "success" },
};

/** No proposal and less than a month left: the notice is already missed. */
export const isOverdue = (r: UpcomingRenewal) =>
  !r.proposalSent && r.daysLeft <= PROPOSAL_NOTICE_DAYS;

/** What the dashboard counts in the upcoming renewals. */
export function renewalFigures(rows: UpcomingRenewal[]) {
  const overdue = rows.filter(isOverdue);
  return {
    overdue: overdue.length,
    /** Among them, end date already past. */
    lapsed: overdue.filter((r) => r.daysLeft < 0).length,
    preventivesLate: rows.filter((r) => r.preventivesLate).length,
  };
}

export const formatCount = (n: number) => n.toLocaleString("fr-FR");
