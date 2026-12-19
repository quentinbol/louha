import { Badge } from "@/components/ui/badge";
import type { ProposalStatus, Risk } from "@/lib/api/brain-types";
import type { Tone } from "@/lib/domain/tone";

const PROPOSAL_STATUS: Record<ProposalStatus, { label: string; tone: Tone }> = {
  brouillon: { label: "Brouillon", tone: "neutral" },
  validee: { label: "Validée", tone: "info" },
  envoyee: { label: "Envoyée", tone: "success" },
  signee: { label: "Signée", tone: "success" },
  refusee: { label: "Refusée", tone: "danger" },
};

const RISK: Record<Risk, { label: string; tone: Tone }> = {
  critique: { label: "Critique", tone: "danger" },
  eleve: { label: "Risque élevé", tone: "warning" },
  moyen: { label: "Risque moyen", tone: "info" },
  faible: { label: "Risque faible", tone: "neutral" },
};

/** Proposal made in the app, else whether a proposal already went out by email. */
export function ProposalStatusBadge({
  status,
  sentByEmail = false,
}: {
  status: ProposalStatus | undefined;
  sentByEmail?: boolean;
}) {
  if (status)
    return <Badge variant={PROPOSAL_STATUS[status].tone}>{PROPOSAL_STATUS[status].label}</Badge>;
  if (sentByEmail) return <Badge variant="success">Proposée par mail</Badge>;
  return <Badge variant="neutral">À rédiger</Badge>;
}

export function RiskBadge({ risk }: { risk: Risk }) {
  return <Badge variant={RISK[risk].tone}>{RISK[risk].label}</Badge>;
}
