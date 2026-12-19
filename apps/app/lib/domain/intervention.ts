import type { InterventionStatus, InterventionType } from "@/lib/api/types";
import type { Tone } from "./tone";

export const INTERVENTION_TYPE: Record<InterventionType, { label: string; tone: Tone }> = {
  depannage: { label: "Dépannage", tone: "danger" },
  revisite: { label: "Retour", tone: "warning" },
  preventive: { label: "Préventive", tone: "success" },
  controle_etancheite: { label: "Contrôle étanchéité", tone: "info" },
  installation: { label: "Installation", tone: "info" },
  visite_devis: { label: "Visite devis", tone: "neutral" },
};

export const INTERVENTION_STATUS: Record<InterventionStatus, string> = {
  planifiee: "Planifiée",
  en_cours: "En cours",
  en_attente_piece: "En attente de pièce",
  terminee: "Terminée",
  client_absent: "Client absent",
  annulee: "Annulée",
};

/** Breakdowns and return visits: what a maintenance contract is meant to cover. */
export const isCorrective = (type: InterventionType) => type === "depannage" || type === "revisite";
