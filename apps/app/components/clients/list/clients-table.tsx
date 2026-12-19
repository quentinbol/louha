"use client";

import { cn } from "cn";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { TONE_TEXT } from "@/components/common/tone-dot";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { endDateHint } from "@/lib/domain/client-status";
import { BRANCH_LABEL, TIER_LABEL } from "@/lib/domain/contract";
import { formatDate, formatEuro } from "@/lib/format";
import { ClientStatusBadge } from "../client-status-badge";
import type { ClientRow } from "./client-rows";

const initials = (name = "") =>
  name
    .split(/\s+/)
    .filter((word) => /^\p{L}/u.test(word))
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join("");

/** One row per client; a row opens the client page. */
export function ClientsTable({ rows }: { rows: ClientRow[] }) {
  const router = useRouter();

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="pl-4">Client</TableHead>
          <TableHead className="hidden @4xl:table-cell">Agence</TableHead>
          <TableHead className="hidden @4xl:table-cell">Formule</TableHead>
          <TableHead>Statut</TableHead>
          <TableHead className="hidden @xl:table-cell">Fin du contrat</TableHead>
          <TableHead className="hidden pr-4 text-right @2xl:table-cell">Montant annuel</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map(({ contract, status }) => {
          const client = contract.client;
          const href = `/clients/${client?.reference}`;
          const hint = endDateHint(status, contract.endDate);
          return (
            <TableRow
              key={contract.id}
              className="cursor-pointer"
              onClick={() => router.push(href)}
            >
              <TableCell className="max-w-48 py-2.5 pl-4 @xl:max-w-80">
                <div className="flex items-center gap-3">
                  <span className="hidden size-8 shrink-0 place-items-center rounded-lg bg-muted text-xs font-semibold text-muted-foreground @xl:grid">
                    {initials(client?.name)}
                  </span>
                  <div className="min-w-0">
                    <Link
                      href={href}
                      className="block truncate font-medium hover:text-primary"
                      onClick={(event) => event.stopPropagation()}
                    >
                      {client?.name}
                    </Link>
                    <span className="block truncate text-xs text-muted-foreground">
                      {client?.city} · {client?.reference}
                    </span>
                  </div>
                </div>
              </TableCell>
              <TableCell className="hidden @4xl:table-cell">
                {BRANCH_LABEL[contract.branch]}
              </TableCell>
              <TableCell className="hidden @4xl:table-cell">{TIER_LABEL[contract.tier]}</TableCell>
              <TableCell>
                <ClientStatusBadge status={status} />
              </TableCell>
              <TableCell className="hidden @xl:table-cell">
                <span className="block tabular-nums">{formatDate(contract.endDate)}</span>
                {hint && (
                  <span className={cn("block text-xs", TONE_TEXT[hint.tone])}>{hint.text}</span>
                )}
              </TableCell>
              <TableCell className="hidden pr-4 text-right font-medium tabular-nums @2xl:table-cell">
                {formatEuro(contract.annualPrice)}
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
