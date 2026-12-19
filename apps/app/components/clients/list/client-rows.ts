import type { Contract } from "@/lib/api/types";
import { type ClientStatus, clientStatus, STATUS_ORDER } from "@/lib/domain/client-status";

export interface ClientRow {
  contract: Contract;
  status: ClientStatus;
}

/** Upcoming end dates first for live contracts, most recent first for ended ones. */
const byEndDate = (a: ClientRow, b: ClientRow) => {
  const diff = (a.contract.endDate ?? "").localeCompare(b.contract.endDate ?? "");
  return a.status === "perdu" || a.status === "resilie" ? -diff : diff;
};

/** Rows in priority order: what needs action first. */
export const toClientRows = (contracts: Contract[]): ClientRow[] =>
  contracts
    .map((contract) => ({ contract, status: clientStatus(contract) }))
    .sort(
      (a, b) => STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status) || byEndDate(a, b),
    );

export type StatusSummary = Partial<Record<ClientStatus, { count: number; amount: number }>>;

/** Number of clients and annual amount per status. */
export const summarize = (rows: ClientRow[]) =>
  rows.reduce<StatusSummary>((summary, { status, contract }) => {
    const entry = summary[status] ?? { count: 0, amount: 0 };
    summary[status] = { count: entry.count + 1, amount: entry.amount + contract.annualPrice };
    return summary;
  }, {});

export const matchesSearch = ({ contract }: ClientRow, term: string) =>
  [contract.client?.name, contract.client?.city, contract.client?.reference].some((field) =>
    field?.toLowerCase().includes(term),
  );
