"use client";

import { useMemo } from "react";
import { EmptyState, ErrorState } from "@/components/common/feedback";
import { Pagination } from "@/components/common/pagination";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useListAllContractsQuery } from "@/lib/api/resources";
import { PAGE_SIZES, selectRows } from "./client-filters";
import { toClientRows } from "./client-rows";
import { ClientsTable } from "./clients-table";
import { ClientsToolbar } from "./clients-toolbar";
import { StatusTiles } from "./status-tiles";
import { useClientFilters } from "./use-client-filters";

export function ClientsView() {
  const { data, isLoading, isError, refetch } = useListAllContractsQuery();
  const [filters, update] = useClientFilters();

  const rows = useMemo(() => toClientRows(data ?? []), [data]);
  const { summary, matches } = useMemo(() => selectRows(rows, filters), [rows, filters]);

  if (isError) return <ErrorState onRetry={refetch} />;
  if (isLoading) return <Skeleton className="h-96 w-full" />;

  const pageCount = Math.max(1, Math.ceil(matches.length / filters.pageSize));
  const page = Math.min(filters.page, pageCount);
  const start = (page - 1) * filters.pageSize;

  return (
    <div className="@container flex min-w-0 flex-col gap-6">
      <StatusTiles
        value={filters.status}
        summary={summary}
        onChange={(status) => update({ status })}
      />
      <ClientsToolbar filters={filters} onChange={update} />
      <Card className="gap-0 overflow-hidden py-0">
        {matches.length ? (
          <>
            <ClientsTable rows={matches.slice(start, start + filters.pageSize)} />
            <Pagination
              page={page}
              pageSize={filters.pageSize}
              pageSizes={PAGE_SIZES}
              total={matches.length}
              noun="clients"
              onPageChange={(next) => {
                update({ page: next });
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              onPageSizeChange={(pageSize) => update({ pageSize })}
            />
          </>
        ) : (
          <div className="p-6">
            <EmptyState
              title="Aucun client ne correspond."
              description="Changez la recherche ou retirez un filtre."
            />
          </div>
        )}
      </Card>
    </div>
  );
}
