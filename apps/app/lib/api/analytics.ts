import { lastMonths } from "@/lib/domain/analytics";
import { TODAY } from "@/lib/domain/calendar";
import { baseApi } from "./base-api";

/** Visits per month: repairs, and the preventive visits the contracts promise. */
export interface InterventionMonth {
  /** First day of the month, "YYYY-MM-DD". */
  month: string;
  depannage: number;
  preventive: number;
}

const TYPES = ["depannage", "preventive"] as const;
const MONTHS = 12;

const analyticsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    /** The API has no per-month count: one single-row request per month and type, read meta.total. */
    getInterventionsByMonth: build.query<InterventionMonth[], void>({
      async queryFn(_arg, _api, _extra, baseQuery) {
        const months = lastMonths(TODAY, MONTHS);
        const results = await Promise.all(
          months.flatMap(({ from, to }) =>
            TYPES.map((type) =>
              baseQuery({
                url: "/interventions",
                params: { type, "scheduledDate[gte]": from, "scheduledDate[lt]": to, limit: 1 },
              }),
            ),
          ),
        );
        const failed = results.find((result) => result.error);
        if (failed?.error) return { error: failed.error };
        const total = (i: number) => (results[i].data as { meta: { total: number } }).meta.total;
        return {
          data: months.map(({ from }, i) => ({
            month: from,
            depannage: total(i * TYPES.length),
            preventive: total(i * TYPES.length + 1),
          })),
        };
      },
    }),
  }),
});

export const { useGetInterventionsByMonthQuery } = analyticsApi;
