import { CalendarX2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { Intervention } from "@/lib/api/types";
import { INTERVENTION_STATUS, INTERVENTION_TYPE } from "@/lib/domain/intervention";
import { formatDate } from "@/lib/format";

export function InterventionItem({ intervention }: { intervention: Intervention }) {
  const type = INTERVENTION_TYPE[intervention.type];
  const machine = intervention.equipment?.type ?? intervention.equipmentLabel;

  return (
    <li className="flex flex-col gap-1 py-3 sm:flex-row sm:items-start sm:gap-4">
      <span className="shrink-0 pt-0.5 text-xs text-muted-foreground tabular-nums sm:w-24">
        {formatDate(intervention.scheduledDate)}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
          <Badge variant={type.tone}>{type.label}</Badge>
          {machine && <span className="min-w-0 truncate text-sm font-medium">{machine}</span>}
          {intervention.status !== "terminee" && (
            <span className="ml-auto shrink-0 text-xs text-muted-foreground">
              {INTERVENTION_STATUS[intervention.status]}
            </span>
          )}
        </div>
        {intervention.reportedSymptom && (
          <p className="mt-1 line-clamp-1 text-xs text-muted-foreground">
            {intervention.reportedSymptom}
          </p>
        )}
      </div>
    </li>
  );
}

/** Row placed in the timeline at the date the contract stopped. */
export function ContractEndMarker({ endDate }: { endDate: string }) {
  return (
    <li className="-mx-6 flex items-center gap-2 bg-danger-soft px-6 py-2 text-xs font-medium text-danger">
      <CalendarX2 className="size-3.5 shrink-0" />
      Fin du contrat le {formatDate(endDate)}. Au-dessus, tout est hors contrat.
    </li>
  );
}
