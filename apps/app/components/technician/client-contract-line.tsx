import { cn } from "cn";
import { type LucideIcon, ShieldAlert, ShieldCheck, ShieldOff } from "lucide-react";
import type { Contract } from "@/lib/api/types";
import { CLIENT_STATUS, type ClientStatus } from "@/lib/domain/client-status";
import { TIER_LABEL } from "@/lib/domain/contract";
import type { Tone } from "@/lib/domain/tone";
import { formatDate } from "@/lib/format";

const TONE_STYLE: Record<Tone, string> = {
  danger: "bg-danger-soft text-danger",
  warning: "bg-warning-soft text-warning",
  success: "bg-success-soft text-success",
  info: "bg-info-soft text-info",
  neutral: "bg-muted text-muted-foreground",
};

const ICON: Record<ClientStatus, LucideIcon> = {
  sous_contrat: ShieldCheck,
  a_renouveler: ShieldAlert,
  perdu: ShieldOff,
  resilie: ShieldOff,
  sans_contrat: ShieldOff,
};

function notice(status: ClientStatus, contract: Contract | undefined) {
  const tier = contract ? TIER_LABEL[contract.tier] : "";
  const end = formatDate(contract?.endDate ?? null);
  switch (status) {
    case "sous_contrat":
      return { title: `Sous contrat ${tier}` };
    case "a_renouveler":
      return { title: `Contrat ${tier} à renouveler`, detail: `Il se termine le ${end}.` };
    case "perdu":
      return { title: `Contrat ${tier} échu le ${end}`, detail: "Ce passage n'est plus couvert." };
    case "resilie":
      return {
        title: `Contrat ${tier} résilié, fin le ${end}`,
        detail: "Ce passage n'est pas couvert.",
      };
    default:
      return { title: "Pas de contrat de maintenance", detail: "Ce passage n'est pas couvert." };
  }
}

/** Tells the technician, in the status colour, whether this visit is covered by a contract. */
export function ClientContractLine({
  status,
  contract,
}: {
  status: ClientStatus;
  contract?: Contract;
}) {
  const { title, detail } = notice(status, contract);
  const Icon = ICON[status];

  return (
    <div
      className={cn("flex gap-2.5 rounded-lg px-3 py-2.5", TONE_STYLE[CLIENT_STATUS[status].tone])}
    >
      <Icon className="mt-0.5 size-4 shrink-0" />
      <div className="min-w-0 text-sm">
        <p className="font-medium">{title}</p>
        {detail && <p className="mt-0.5 text-xs">{detail}</p>}
      </div>
    </div>
  );
}
