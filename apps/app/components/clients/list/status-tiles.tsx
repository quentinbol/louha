import { cn } from "cn";
import { ToneDot } from "@/components/common/tone-dot";
import { CLIENT_STATUS, type ClientStatus, STATUS_ORDER } from "@/lib/domain/client-status";
import { formatEuro } from "@/lib/format";
import type { StatusSummary } from "./client-rows";

interface StatusTilesProps {
  value: ClientStatus | null;
  summary: StatusSummary;
  onChange: (value: ClientStatus | null) => void;
}

const AMOUNT_HINT: Partial<Record<ClientStatus, string>> = {
  a_renouveler: "à faire signer",
  perdu: "perdus par an",
};

/** One tile per status: count and annual amount. A tile filters the list; a second click clears. */
export function StatusTiles({ value, summary, onChange }: StatusTilesProps) {
  return (
    <div className="grid grid-cols-2 gap-3 @2xl:grid-cols-4">
      {STATUS_ORDER.map((status) => {
        const { label, tone } = CLIENT_STATUS[status];
        const { count, amount } = summary[status] ?? { count: 0, amount: 0 };
        const active = value === status;
        return (
          <button
            key={status}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(active ? null : status)}
            className={cn(
              "rounded-xl border bg-card p-4 text-left shadow-xs transition-[border-color,box-shadow] hover:border-primary/40 focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none",
              active && "border-primary ring-[3px] ring-primary/15",
            )}
          >
            <span className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <ToneDot tone={tone} />
              {label}
            </span>
            <span className="mt-2 block text-2xl font-semibold tracking-tight tabular-nums">
              {count.toLocaleString("fr-FR")}
            </span>
            <span className="block text-xs text-muted-foreground tabular-nums">
              {formatEuro(amount)} {AMOUNT_HINT[status] ?? "par an"}
            </span>
          </button>
        );
      })}
    </div>
  );
}
