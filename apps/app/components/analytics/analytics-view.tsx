"use client";

import { useGetDashboardStatsQuery, useGetUpcomingRenewalsQuery } from "@/lib/api/dashboard";
import { InboxByCategoryChart } from "./inbox-by-category-chart";
import { InterventionsByMonthChart } from "./interventions-by-month-chart";
import { LostByQuarterChart } from "./lost-by-quarter-chart";
import { LostContractsRings } from "./lost-contracts-rings";
import { RenewalsByWeekChart } from "./renewals-by-week-chart";

/** The renewal leak in charts: what was lost, why, what is coming, and what clients write. */
export function AnalyticsView() {
  const stats = useGetDashboardStatsQuery();
  const renewals = useGetUpcomingRenewalsQuery();
  const statsState = { loading: stats.isLoading, failed: stats.isError, onRetry: stats.refetch };

  return (
    <div className="@container">
      <div className="grid gap-4 @3xl:grid-cols-2">
        <LostByQuarterChart stats={stats.data} {...statsState} />
        <LostContractsRings stats={stats.data} {...statsState} />
        <RenewalsByWeekChart
          renewals={renewals.data}
          loading={renewals.isLoading}
          failed={renewals.isError}
          onRetry={renewals.refetch}
        />
        <InboxByCategoryChart stats={stats.data} {...statsState} />
        <InterventionsByMonthChart className="@3xl:col-span-2" />
      </div>
    </div>
  );
}
