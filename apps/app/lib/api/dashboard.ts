import { baseApi } from "./base-api";
import type { DashboardStats, UpcomingRenewals } from "./dashboard-types";

/** Horizon of the dashboard: express contracts reaching their end date within 90 days. */
export const UPCOMING_DAYS = 90;

/** Figures of the manager's dashboard. */
export const dashboardApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getDashboardStats: build.query<DashboardStats, void>({ query: () => "/brain/stats" }),
    getUpcomingRenewals: build.query<UpcomingRenewals, void>({
      query: () => ({
        url: "/brain/echeances",
        params: { days: UPCOMING_DAYS, renewal: "expresse" },
      }),
    }),
  }),
});

export const { useGetDashboardStatsQuery, useGetUpcomingRenewalsQuery } = dashboardApi;
