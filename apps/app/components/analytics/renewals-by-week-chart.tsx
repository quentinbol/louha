"use client";

import { Bar } from "@/components/charts/bar";
import { BarChart } from "@/components/charts/bar-chart";
import { BarXAxis } from "@/components/charts/bar-x-axis";
import { Grid } from "@/components/charts/grid";
import { ChartTooltip } from "@/components/charts/tooltip";
import { formatCount, RISK } from "@/components/dashboard/renewal-figures";
import { useIsMobile } from "@/hooks/use-mobile";
import type { RenewalRisk, UpcomingRenewals } from "@/lib/api/dashboard-types";
import { renewalsByWeek } from "@/lib/domain/analytics";
import { TODAY } from "@/lib/domain/calendar";
import { ChartCard } from "./chart-card";
import { BAR_RADIUS, CHART_HEIGHT, CHART_MARGIN } from "./chart-style";

/** One blue, darker as the risk rises (checked as an ordinal ramp). Most urgent at the base. */
const SERIES: { risk: RenewalRisk; color: string }[] = [
  { risk: "critique", color: "#0e3d7e" },
  { risk: "eleve", color: "#1b64be" },
  { risk: "moyen", color: "#519ced" },
  { risk: "faible", color: "#84b9f3" },
];

const WEEKS = 13;
const STACK_GAP = 2;

/** When the express renewals fall due in the next 90 days, and how risky each one is. */
export function RenewalsByWeekChart({
  renewals,
  loading,
  failed,
  onRetry,
  className,
}: {
  renewals: UpcomingRenewals | undefined;
  loading: boolean;
  failed: boolean;
  onRetry: () => void;
  className?: string;
}) {
  const isMobile = useIsMobile();
  const weeks = renewalsByWeek(renewals?.data ?? [], TODAY, WEEKS);
  // Only the risk levels present: a legend entry with no bar would read as a missing series.
  const series = SERIES.filter(({ risk }) => weeks.some((week) => week[risk] > 0));
  const withoutProposal = renewals?.data.filter((r) => !r.proposalSent).length ?? 0;

  return (
    <ChartCard
      title="Échéances à venir"
      description="Reconductions expresses des 90 prochains jours, par semaine de fin."
      figure={
        renewals && {
          value: formatCount(renewals.data.length),
          caption: `dont ${formatCount(withoutProposal)} sans proposition`,
        }
      }
      legend={series.map(({ risk, color }) => ({ label: RISK[risk].label, color }))}
      loading={loading}
      failed={failed}
      onRetry={onRetry}
      table={{
        columns: ["Semaine", ...series.map(({ risk }) => RISK[risk].label)],
        rows: weeks.map((week) => [week.label, ...series.map(({ risk }) => week[risk])]),
      }}
      footnote="Échus : date de fin passée, aucun renouvellement signé."
      className={className}
    >
      <BarChart
        data={weeks}
        xDataKey="label"
        stacked
        stackGap={STACK_GAP}
        barGap={0.35}
        aspectRatio="auto"
        className={CHART_HEIGHT}
        margin={CHART_MARGIN}
      >
        <Grid horizontal numTicksRows={4} />
        {series.map(({ risk, color }) => (
          // stackGap on each Bar too: bklit rounds the lower segments only when it is set there.
          <Bar key={risk} dataKey={risk} fill={color} lineCap={BAR_RADIUS} stackGap={STACK_GAP} />
        ))}
        <BarXAxis maxLabels={isMobile ? 4 : 7} />
        <ChartTooltip
          rows={(point) =>
            series
              .filter(({ risk }) => Number(point[risk]) > 0)
              .map(({ risk, color }) => ({
                color,
                label: RISK[risk].label,
                value: Number(point[risk]),
              }))
          }
        />
      </BarChart>
    </ChartCard>
  );
}
