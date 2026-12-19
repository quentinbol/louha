"use client";

import { cn } from "cn";
import { EmptyState, ErrorState } from "@/components/common/feedback";
import { Pagination } from "@/components/common/pagination";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useGetInboxCountsQuery, useGetInboxQuery } from "@/lib/api/inbox";
import { CategoryTiles } from "./category-tiles";
import { InboxTable } from "./inbox-table";
import { PAGE_SIZES, useInboxFilters } from "./use-inbox-filters";

export function InboxView() {
  const [filters, update] = useInboxFilters();
  const { data: counts } = useGetInboxCountsQuery();
  const { data, isLoading, isFetching, isError, refetch } = useGetInboxQuery({
    category: filters.category ?? undefined,
    page: filters.page,
    limit: filters.pageSize,
  });

  return (
    <div className="@container flex min-w-0 flex-col gap-6">
      <CategoryTiles
        value={filters.category}
        counts={counts}
        onChange={(category) => update({ category })}
      />
      {isError ? (
        <ErrorState onRetry={refetch} />
      ) : isLoading || !data ? (
        <Skeleton className="h-96 w-full" />
      ) : (
        <Card
          className={cn(
            "gap-0 overflow-hidden py-0 transition-opacity",
            isFetching && "opacity-60",
          )}
        >
          {data.data.length ? (
            <>
              <InboxTable messages={data.data} />
              <Pagination
                page={Math.min(filters.page, Math.max(1, data.meta.pages))}
                pageSize={filters.pageSize}
                pageSizes={PAGE_SIZES}
                total={data.meta.total}
                noun="messages"
                onPageChange={(page) => {
                  update({ page });
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                onPageSizeChange={(pageSize) => update({ pageSize })}
              />
            </>
          ) : (
            <div className="p-6">
              <EmptyState
                title="Aucun message sans réponse."
                description="Tous les messages de cette catégorie ont reçu une réponse."
              />
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
