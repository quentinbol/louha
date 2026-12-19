import type { InboxAction, InboxCategory, InboxMessage } from "@/lib/api/inbox";
import type { Tone } from "@/lib/domain/tone";

export const CATEGORY: Record<InboxCategory, { label: string; tone: Tone }> = {
  plus_sous_contrat: { label: "Plus sous contrat", tone: "danger" },
  contestation_facture: { label: "Facture contestée", tone: "warning" },
  demande_contrat: { label: "Demande de contrat", tone: "info" },
};

export const VERDICT: Record<InboxAction, { label: string; tone: Tone }> = {
  proposer_renouvellement: { label: "Échu sans renouvellement", tone: "danger" },
  rassurer: { label: "Toujours sous contrat", tone: "success" },
  proposer_contrat: { label: "Aucun contrat actif", tone: "warning" },
  verifier: { label: "Facture introuvable", tone: "warning" },
  avoir_probable: { label: "Avoir probable", tone: "success" },
  contestation_non_fondee: { label: "Contestation non fondée", tone: "neutral" },
  preparer_proposition: { label: "Proposition à préparer", tone: "info" },
  repondre: { label: "À répondre", tone: "neutral" },
};

/** Draft the renewal when the contract lapsed; otherwise the row opens the client page. */
export function renewalHref(message: InboxMessage): string | null {
  const contract = message.latestContract;
  return message.verdict.action === "proposer_renouvellement" && contract
    ? `/echeances?contrat=${encodeURIComponent(contract.reference)}`
    : null;
}
