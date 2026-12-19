import { CalendarClock, FileText, RefreshCw, Wallet } from "lucide-react";
import type { Contract } from "@/lib/api/types";
import { TODAY } from "@/lib/domain/calendar";
import type { ClientStatus } from "@/lib/domain/client-status";
import { TIER_LABEL } from "@/lib/domain/contract";
import { daysBetween, formatDate, formatEuro } from "@/lib/format";
import { Fact } from "./fact";

const plural = (n: number, word: string) => `${n} ${word}${n > 1 ? "s" : ""}`;

function relativeDays(endDate: string) {
  const days = daysBetween(TODAY, endDate);
  if (days === 0) return "aujourd'hui";
  return days > 0 ? `dans ${plural(days, "jour")}` : `il y a ${plural(-days, "jour")}`;
}

const END_TONE: Partial<Record<ClientStatus, "warning" | "danger">> = {
  a_renouveler: "warning",
  perdu: "danger",
};

/** The four figures a contract manager reads first, side by side. */
export function ContractFacts({ contract, status }: { contract: Contract; status: ClientStatus }) {
  const endTone = END_TONE[status];
  return (
    <div className="grid grid-cols-2 gap-px bg-border xl:grid-cols-4">
      <Fact
        icon={FileText}
        label="Formule"
        value={TIER_LABEL[contract.tier]}
        hint={<span className="font-mono">{contract.reference}</span>}
      />
      <Fact
        icon={Wallet}
        label="Montant annuel"
        value={formatEuro(contract.annualPrice)}
        hint={`${plural(contract.equipmentCount, "machine")} au contrat`}
      />
      <Fact
        icon={CalendarClock}
        label="Fin du contrat"
        value={formatDate(contract.endDate)}
        hint={
          endTone && contract.endDate
            ? relativeDays(contract.endDate)
            : `début le ${formatDate(contract.startDate)}`
        }
        tone={endTone}
      />
      <Fact
        icon={RefreshCw}
        label="Renouvellement"
        value={contract.renewal === "expresse" ? "À faire signer" : "Automatique"}
        hint={contract.lastRenewalDate && `dernier le ${formatDate(contract.lastRenewalDate)}`}
      />
    </div>
  );
}
