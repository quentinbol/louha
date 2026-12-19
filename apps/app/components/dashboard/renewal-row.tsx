import { cn } from "cn";
import Link from "next/link";
import { TONE_TEXT } from "@/components/common/tone-dot";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TableCell, TableRow } from "@/components/ui/table";
import type { UpcomingRenewal } from "@/lib/api/dashboard-types";
import { BRANCH_LABEL, TIER_LABEL } from "@/lib/domain/contract";
import { formatDate, formatEuro } from "@/lib/format";
import { isOverdue, RISK } from "./renewal-figures";

const dueIn = (days: number) =>
  days < 0 ? `dépassée de ${-days} j` : days === 0 ? "aujourd'hui" : `dans ${days} j`;

/** One contract to renew. Narrow containers show the end date under the client name. */
export function RenewalRow({ row }: { row: UpcomingRenewal }) {
  const risk = RISK[row.risk];
  const dueTone = isOverdue(row) ? TONE_TEXT.danger : "text-muted-foreground";
  return (
    <TableRow>
      <TableCell className="max-w-48 py-2.5 pl-4 @xl:max-w-72">
        <Link
          href={`/clients/${encodeURIComponent(row.client.reference)}`}
          className="block truncate font-medium hover:text-primary"
        >
          {row.client.name}
        </Link>
        <span className="block truncate text-xs text-muted-foreground">
          {[row.client.city, BRANCH_LABEL[row.branch]].filter(Boolean).join(" · ")}
        </span>
        <span className={cn("block truncate text-xs @md:hidden", dueTone)}>
          {formatDate(row.endDate)}, {dueIn(row.daysLeft)}
        </span>
      </TableCell>
      <TableCell className="hidden @2xl:table-cell">
        <span className="block font-mono text-xs">{row.reference}</span>
        <span className="block text-xs text-muted-foreground tabular-nums">
          {TIER_LABEL[row.tier]} · {formatEuro(row.annualPrice)}
        </span>
      </TableCell>
      <TableCell className="hidden @md:table-cell">
        <span className="block whitespace-nowrap tabular-nums">{formatDate(row.endDate)}</span>
        <span className={cn("block text-xs", dueTone)}>{dueIn(row.daysLeft)}</span>
      </TableCell>
      <TableCell
        className={cn("hidden tabular-nums @4xl:table-cell", row.preventivesLate && "text-warning")}
      >
        {row.preventivesDone} sur {row.preventivesDue}
      </TableCell>
      <TableCell className="hidden whitespace-normal @xl:table-cell">
        <Badge variant={risk.tone}>{risk.label}</Badge>
        <span className="mt-1 hidden text-xs text-muted-foreground @5xl:block">
          {row.reasons.join(" · ")}
        </span>
      </TableCell>
      <TableCell className="pr-4 text-right">
        <Button asChild size="sm" variant="outline">
          <Link href={`/echeances?contrat=${encodeURIComponent(row.reference)}`}>Préparer</Link>
        </Button>
      </TableCell>
    </TableRow>
  );
}
