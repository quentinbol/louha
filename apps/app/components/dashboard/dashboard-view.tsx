"use client";

import { ErrorState } from "@/components/common/feedback";
import { Skeleton } from "@/components/ui/skeleton";
import { useGetDashboardStatsQuery, useGetUpcomingRenewalsQuery } from "@/lib/api/dashboard";
import { KpiTiles } from "./kpi-tiles";
import { RenewalRateCard } from "./renewal-rate-card";
import { RenewalsCard } from "./renewals-card";

export function DashboardView() {
  const stats = useGetDashboardStatsQuery();
  const renewals = useGetUpcomingRenewalsQuery();

  if (stats.isError || renewals.isError)
    return (
      <ErrorState
        onRetry={() => {
          stats.refetch();
          renewals.refetch();
        }}
      />
    );
  if (!stats.data || !renewals.data)
    return (
      <div className="flex flex-col gap-6">
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-96 w-full" />
      </div>
    );

  return (
    <div className="@container flex min-w-0 flex-col gap-6">
      <KpiTiles stats={stats.data} renewals={renewals.data.data} />
      <RenewalsCard rows={renewals.data.data} />
      <RenewalRateCard stats={stats.data} />
    </div>
  );
}
