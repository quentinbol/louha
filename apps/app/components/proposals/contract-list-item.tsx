import { cn } from "cn";
import Link from "next/link";
import type { ProposalStatus, Risk } from "@/lib/api/brain-types";
import { formatDate, formatEuro } from "@/lib/format";
import { ProposalStatusBadge, RiskBadge } from "./proposal-badges";

export interface ContractRow {
  reference: string;
  clientName: string;
  city: string | null;
  endDate: string;
  /** Days before the end date; negative once it is past. */
  days: number;
  annualPrice: number;
  risk?: Risk;
  proposal?: ProposalStatus;
  sentByEmail: boolean;
}

const daysLabel = (days: number) =>
  days < 0 ? `échu depuis ${-days} j` : days === 0 ? "finit aujourd'hui" : `dans ${days} j`;

/** One contract of the list; opens it in the editor through ?contrat=. */
export function ContractListItem({ row, selected }: { row: ContractRow; selected: boolean }) {
  return (
    <li>
      <Link
        href={`/echeances?contrat=${encodeURIComponent(row.reference)}`}
        scroll={false}
        aria-current={selected ? "true" : undefined}
        className={cn(
          "flex flex-col gap-1.5 border-l-2 border-transparent px-4 py-3 transition-colors hover:bg-muted/50",
          selected && "border-primary bg-accent hover:bg-accent",
        )}
      >
        <span className="flex items-start justify-between gap-2">
          <span className="min-w-0">
            <span className="block truncate text-sm font-medium">{row.clientName}</span>
            <span className="block truncate text-xs text-muted-foreground">
              {row.city ? `${row.city} · ` : ""}
              <span className="font-mono">{row.reference}</span>
            </span>
          </span>
          <ProposalStatusBadge status={row.proposal} sentByEmail={row.sentByEmail} />
        </span>
        <span className="flex items-center justify-between gap-2 text-xs">
          <span className="flex min-w-0 items-center gap-2">
            {row.risk && <RiskBadge risk={row.risk} />}
            <span
              className={cn(
                "truncate text-muted-foreground",
                row.days < 0 && "text-danger",
                row.days >= 0 && row.days <= 30 && "text-warning",
              )}
            >
              {formatDate(row.endDate)}, {daysLabel(row.days)}
            </span>
          </span>
          <span className="shrink-0 font-medium tabular-nums">{formatEuro(row.annualPrice)}</span>
        </span>
      </Link>
    </li>
  );
}
