"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { Contract } from "@/lib/api/types";
import { TODAY } from "@/lib/domain/calendar";
import { BRANCH_LABEL } from "@/lib/domain/contract";
import { daysBetween, formatDate, formatEuro } from "@/lib/format";
import { TierBadge } from "./contract-badges";

/** Contracts with their client; a row opens the contract page. */
export function ContractsTable({ contracts }: { contracts: Contract[] }) {
  const router = useRouter();

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Client</TableHead>
          <TableHead className="hidden md:table-cell">Contrat</TableHead>
          <TableHead>Échéance</TableHead>
          <TableHead className="hidden sm:table-cell">Agence</TableHead>
          <TableHead className="text-right">Montant annuel</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {contracts.map((contract) => (
          <TableRow
            key={contract.id}
            className="cursor-pointer"
            onClick={() => router.push(`/clients/${contract.client?.reference}`)}
          >
            <TableCell className="max-w-64">
              <Link
                href={`/clients/${contract.client?.reference}`}
                className="block truncate font-medium hover:text-primary"
                onClick={(event) => event.stopPropagation()}
              >
                {contract.client?.name}
              </Link>
              <span className="block truncate text-xs text-muted-foreground">
                {contract.client?.city}
              </span>
            </TableCell>
            <TableCell className="hidden md:table-cell">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs text-muted-foreground">
                  {contract.reference}
                </span>
                <TierBadge tier={contract.tier} />
              </div>
            </TableCell>
            <TableCell>
              <span className="block">{formatDate(contract.endDate)}</span>
              {contract.endDate && (
                <span className="block text-xs text-muted-foreground">
                  il y a {daysBetween(contract.endDate, TODAY)} jours
                </span>
              )}
            </TableCell>
            <TableCell className="hidden sm:table-cell">
              <Badge variant="neutral">{BRANCH_LABEL[contract.branch]}</Badge>
            </TableCell>
            <TableCell className="text-right font-medium tabular-nums">
              {formatEuro(contract.annualPrice)}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
