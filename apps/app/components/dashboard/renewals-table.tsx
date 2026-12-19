import { Table, TableBody, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { UpcomingRenewal } from "@/lib/api/dashboard-types";
import { RenewalRow } from "./renewal-row";

/** One row per contract to renew; columns appear as the container widens. */
export function RenewalsTable({ rows }: { rows: UpcomingRenewal[] }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="pl-4">Client</TableHead>
          <TableHead className="hidden @2xl:table-cell">Contrat</TableHead>
          <TableHead className="hidden @md:table-cell">Échéance</TableHead>
          <TableHead className="hidden @4xl:table-cell">Préventives</TableHead>
          <TableHead className="hidden @xl:table-cell">Risque</TableHead>
          <TableHead className="pr-4 text-right">
            <span className="sr-only">Action</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => (
          <RenewalRow key={row.id} row={row} />
        ))}
      </TableBody>
    </Table>
  );
}
