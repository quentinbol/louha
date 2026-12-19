import type { Branch, ContractTier } from "@/lib/api/types";
import { type ClientStatus, STATUS_ORDER } from "@/lib/domain/client-status";
import { BRANCH_LABEL, TIER_LABEL } from "@/lib/domain/contract";
import { type ClientRow, matchesSearch, summarize } from "./client-rows";

export const SORT_LABEL = {
  priorite: "Priorité",
  fin: "Fin du contrat",
  montant: "Montant annuel",
  nom: "Nom",
} as const;
export type SortKey = keyof typeof SORT_LABEL;

export const PAGE_SIZES = [25, 50, 100] as const;

export interface ClientFilters {
  status: ClientStatus | null;
  branch: Branch | null;
  tier: ContractTier | null;
  search: string;
  sort: SortKey;
  page: number;
  pageSize: number;
}

export const DEFAULT_FILTERS: ClientFilters = {
  status: null,
  branch: null,
  tier: null,
  search: "",
  sort: "priorite",
  page: 1,
  pageSize: PAGE_SIZES[0],
};

const keys = <T extends string>(record: Record<T, unknown>) => Object.keys(record) as T[];
const oneOf = <T extends string>(value: string | null, options: readonly T[]): T | null =>
  options.find((option) => option === value) ?? null;

/** Filters from the URL query (French keys), ignoring unknown values. */
export function parseFilters(query: { get: (key: string) => string | null }): ClientFilters {
  const pageSize = Number(query.get("taille"));
  return {
    status: oneOf(query.get("statut"), STATUS_ORDER),
    branch: oneOf(query.get("agence"), keys(BRANCH_LABEL)),
    tier: oneOf(query.get("formule"), keys(TIER_LABEL)),
    search: query.get("q") ?? "",
    sort: oneOf(query.get("tri"), keys(SORT_LABEL)) ?? DEFAULT_FILTERS.sort,
    page: Math.max(1, Math.floor(Number(query.get("page"))) || 1),
    pageSize: PAGE_SIZES.find((size) => size === pageSize) ?? DEFAULT_FILTERS.pageSize,
  };
}

/** The URL query of the filters; default values are left out. */
export function toQuery(filters: ClientFilters): string {
  const query = new URLSearchParams();
  if (filters.status) query.set("statut", filters.status);
  if (filters.branch) query.set("agence", filters.branch);
  if (filters.tier) query.set("formule", filters.tier);
  if (filters.search) query.set("q", filters.search);
  if (filters.sort !== DEFAULT_FILTERS.sort) query.set("tri", filters.sort);
  if (filters.page > 1) query.set("page", String(filters.page));
  if (filters.pageSize !== DEFAULT_FILTERS.pageSize) query.set("taille", String(filters.pageSize));
  return query.toString();
}

const SORTERS: Record<Exclude<SortKey, "priorite">, (a: ClientRow, b: ClientRow) => number> = {
  fin: (a, b) => (a.contract.endDate ?? "~").localeCompare(b.contract.endDate ?? "~"),
  montant: (a, b) => b.contract.annualPrice - a.contract.annualPrice,
  nom: (a, b) => (a.contract.client?.name ?? "").localeCompare(b.contract.client?.name ?? "", "fr"),
};

/**
 * `summary` counts each status within the other filters, so the status tiles read
 * "how many at Lyon", etc. `matches` also applies the status, then the sort.
 */
export function selectRows(rows: ClientRow[], filters: ClientFilters) {
  const term = filters.search.trim().toLowerCase();
  const scoped = rows.filter(
    (row) =>
      (!filters.branch || row.contract.branch === filters.branch) &&
      (!filters.tier || row.contract.tier === filters.tier) &&
      (!term || matchesSearch(row, term)),
  );
  const matches = filters.status ? scoped.filter((row) => row.status === filters.status) : scoped;
  // toClientRows already gives the priority order.
  const sorted = filters.sort === "priorite" ? matches : [...matches].sort(SORTERS[filters.sort]);
  return { summary: summarize(scoped), matches: sorted };
}

export const hasActiveFilters = (filters: ClientFilters) =>
  Boolean(filters.status || filters.branch || filters.tier || filters.search) ||
  filters.sort !== DEFAULT_FILTERS.sort;
