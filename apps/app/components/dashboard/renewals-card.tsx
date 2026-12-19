"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { EmptyState } from "@/components/common/feedback";
import { Pagination } from "@/components/common/pagination";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import type { UpcomingRenewal } from "@/lib/api/dashboard-types";
import { RenewalsTable } from "./renewals-table";

const PAGE_SIZES = [10, 25, 50] as const;

/** Upcoming express renewals, most at risk first, with the way to the proposals. */
export function RenewalsCard({ rows }: { rows: UpcomingRenewal[] }) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(PAGE_SIZES[0]);
  const start = (page - 1) * pageSize;

  return (
    <Card className="gap-0 overflow-hidden py-0">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-4 @xl:px-6">
        <div className="flex min-w-0 flex-col gap-1">
          <CardTitle>Échéances sous 90 jours</CardTitle>
          <CardDescription>Reconduction expresse, les plus à risque d'abord.</CardDescription>
        </div>
        <Button asChild size="sm">
          <Link href="/echeances">
            Préparer les propositions
            <ArrowRight />
          </Link>
        </Button>
      </div>
      {rows.length ? (
        <>
          <RenewalsTable rows={rows.slice(start, start + pageSize)} />
          <Pagination
            page={page}
            pageSize={pageSize}
            pageSizes={PAGE_SIZES}
            total={rows.length}
            noun="échéances"
            onPageChange={setPage}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setPage(1);
            }}
          />
        </>
      ) : (
        <div className="p-6">
          <EmptyState title="Aucune échéance sous 90 jours." />
        </div>
      )}
    </Card>
  );
}
