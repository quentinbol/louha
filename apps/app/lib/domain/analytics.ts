import type { RenewalRisk } from "@/lib/api/dashboard-types";

const DAY = 86_400_000;
const utc = (iso: string) => Date.parse(`${iso}T00:00:00Z`);
const iso = (time: number) => new Date(time).toISOString().slice(0, 10);

const dayMonth = new Intl.DateTimeFormat("fr-FR", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});

/** "2025-T3" from the API, read as "T3 2025". */
/** "2025-T3" → "T3 2025", or "T3 25" where room is short (a chart axis). */
export const quarterLabel = (quarter: string, short = false) => {
  const [year, q] = quarter.split("-");
  return `${q} ${short ? year.slice(2) : year}`;
};

/** The quarter `today` falls in, as the API writes it: its count is not final yet. */
export const currentQuarter = (today: string) =>
  `${today.slice(0, 4)}-T${Math.floor((Number(today.slice(5, 7)) - 1) / 3) + 1}`;

export interface Month {
  /** First day of the month, "YYYY-MM-DD". */
  from: string;
  /** First day of the next month: the range is [from, to). */
  to: string;
}

/** The `count` full months before the month of `today`, oldest first. */
export const lastMonths = (today: string, count: number): Month[] => {
  const year = Number(today.slice(0, 4));
  const month = Number(today.slice(5, 7)) - 1;
  return Array.from({ length: count }, (_, i) => {
    const start = Date.UTC(year, month - count + i, 1);
    const end = Date.UTC(year, month - count + i + 1, 1);
    return { from: iso(start), to: iso(end) };
  });
};

export type RiskCounts = Record<RenewalRisk, number>;

// A type, not an interface: charts take rows as Record<string, unknown>.
export type RenewalWeek = RiskCounts & { label: string };

const NO_RISK: RiskCounts = { critique: 0, eleve: 0, moyen: 0, faible: 0 };

/**
 * Contracts reaching their end date, per week from `today`, by risk. Contracts already past their
 * end date come first, in their own bar.
 */
export const renewalsByWeek = (
  renewals: { endDate: string; risk: RenewalRisk }[],
  today: string,
  weeks: number,
): RenewalWeek[] => {
  const start = utc(today);
  const buckets: RenewalWeek[] = [
    { label: "Échus", ...NO_RISK },
    ...Array.from({ length: weeks }, (_, i) => ({
      label: dayMonth.format(start + i * 7 * DAY),
      ...NO_RISK,
    })),
  ];
  for (const { endDate, risk } of renewals) {
    const days = Math.round((utc(endDate) - start) / DAY);
    const bucket = days < 0 ? buckets[0] : buckets[Math.floor(days / 7) + 1];
    if (bucket) bucket[risk] += 1;
  }
  // "Échus" only when there is one: an empty first bar would read as a quiet week.
  return buckets[0].critique + buckets[0].eleve + buckets[0].moyen + buckets[0].faible
    ? buckets
    : buckets.slice(1);
};
