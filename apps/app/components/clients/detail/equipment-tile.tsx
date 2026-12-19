import { MapPin } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { Contract, Equipment } from "@/lib/api/types";
import type { Tone } from "@/lib/domain/tone";
import { formatDate } from "@/lib/format";

export function coverage(machine: Equipment, contract?: Contract): { label: string; tone: Tone } {
  if (!contract || machine.contractId !== contract.id)
    return { label: "Non couverte", tone: "neutral" };
  return contract.status === "actif"
    ? { label: "Couverte", tone: "success" }
    : { label: "Plus couverte", tone: "danger" };
}

export function EquipmentTile({ machine, contract }: { machine: Equipment; contract?: Contract }) {
  const { label, tone } = coverage(machine, contract);
  const make = [machine.brand, machine.model].filter(Boolean).join(" · ");

  return (
    <li className="flex flex-col gap-1.5 rounded-lg border bg-card p-3.5">
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm font-medium">{machine.type}</p>
        <Badge variant={tone}>{label}</Badge>
      </div>
      <p className="text-xs text-muted-foreground">{make || "Marque inconnue"}</p>
      <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 text-xs text-muted-foreground">
        {machine.location && (
          <span className="flex items-center gap-1">
            <MapPin className="size-3.5" />
            {machine.location}
          </span>
        )}
        {machine.commissionedOn && (
          <span className="tabular-nums">en service le {formatDate(machine.commissionedOn)}</span>
        )}
        {machine.reference && <span className="ml-auto font-mono">{machine.reference}</span>}
      </div>
    </li>
  );
}
