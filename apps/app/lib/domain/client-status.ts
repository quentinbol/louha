import type { Contract } from "@/lib/api/types";
import { daysBetween } from "@/lib/format";
import { TODAY } from "./calendar";
import type { Tone } from "./tone";

/** Express contracts must be renewed by the manager: flag them this many days before the end date. */
export const RENEWAL_WINDOW_DAYS = 90;

/** A client's situation, read from its maintenance contract (one per client). */
export type ClientStatus = "a_renouveler" | "sous_contrat" | "perdu" | "resilie" | "sans_contrat";

export const CLIENT_STATUS: Record<ClientStatus, { label: string; tone: Tone }> = {
  a_renouveler: { label: "À renouveler", tone: "warning" },
  sous_contrat: { label: "Sous contrat", tone: "success" },
  perdu: { label: "Contrat perdu", tone: "danger" },
  resilie: { label: "Résilié", tone: "neutral" },
  sans_contrat: { label: "Sans contrat", tone: "neutral" },
};

/** Display order: what needs action first. */
export const STATUS_ORDER: ClientStatus[] = ["a_renouveler", "perdu", "sous_contrat", "resilie"];

export function clientStatus(contract: Contract | undefined): ClientStatus {
  if (!contract) return "sans_contrat";
  if (contract.status === "echu_non_renouvele") return "perdu";
  if (contract.status === "resilie") return "resilie";
  const dueSoon =
    contract.renewal === "expresse" &&
    contract.endDate !== null &&
    daysBetween(TODAY, contract.endDate) <= RENEWAL_WINDOW_DAYS;
  return dueSoon ? "a_renouveler" : "sous_contrat";
}

/** How far the end date is, for the statuses where it matters; null otherwise. */
export function endDateHint(
  status: ClientStatus,
  endDate: string | null,
): { text: string; tone: Tone } | null {
  if (!endDate) return null;
  const days = daysBetween(TODAY, endDate);
  if (status === "perdu") return { text: `il y a ${-days} j`, tone: "danger" };
  if (status !== "a_renouveler") return null;
  const text = days < 0 ? `dépassée de ${-days} j` : days === 0 ? "aujourd'hui" : `dans ${days} j`;
  return { text, tone: "warning" };
}
