"use client";

import { useMemo, useState } from "react";
import { BranchFilter, type BranchFilterValue } from "@/components/common/branch-filter";
import { EmptyState, ErrorState } from "@/components/common/feedback";
import { SearchInput } from "@/components/common/search-input";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useListContractsQuery } from "@/lib/api/resources";
import type { Contract } from "@/lib/api/types";
import { ContractsTable } from "../contracts-table";
import { LostContractsStats } from "./lost-contracts-stats";

const matches = (contract: Contract, search: string) =>
  [contract.client?.name, contract.client?.city, contract.reference].some((field) =>
    field?.toLowerCase().includes(search),
  );

export function LostContractsView() {
  const { data, isLoading, isError, refetch } = useListContractsQuery({
    status: "echu_non_renouvele",
    include: "client",
    sort: "-endDate",
    limit: 500,
  });
  const [branch, setBranch] = useState<BranchFilterValue>("all");
  const [search, setSearch] = useState("");

  const contracts = useMemo(() => {
    const term = search.trim().toLowerCase();
    return (data?.data ?? []).filter(
      (c) => (branch === "all" || c.branch === branch) && (!term || matches(c, term)),
    );
  }, [data, branch, search]);

  if (isError) return <ErrorState onRetry={refetch} />;
  if (isLoading) return <Skeleton className="h-96 w-full" />;

  return (
    <>
      <LostContractsStats contracts={contracts} />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <BranchFilter value={branch} onChange={setBranch} />
        <SearchInput value={search} onChange={setSearch} placeholder="Client, ville ou contrat" />
      </div>
      <Card className="py-0">
        {contracts.length ? (
          <ContractsTable contracts={contracts} />
        ) : (
          <EmptyState title="Aucun contrat ne correspond à la recherche." />
        )}
      </Card>
    </>
  );
}
