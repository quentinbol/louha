"use client";

import { Bar } from "@/components/charts/bar";
import { BarChart } from "@/components/charts/bar-chart";
import { BarXAxis } from "@/components/charts/bar-x-axis";
import { Grid } from "@/components/charts/grid";
import { ChartTooltip } from "@/components/charts/tooltip";
import { formatCount } from "@/components/dashboard/renewal-figures";
import { useIsMobile } from "@/hooks/use-mobile";
import type { DashboardStats } from "@/lib/api/dashboard-types";
import { currentQuarter, quarterLabel } from "@/lib/domain/analytics";
import { TODAY } from "@/lib/domain/calendar";
import { formatEuro } from "@/lib/format";
import { ChartCard } from "./chart-card";
import { BAR_RADIUS, CHART_HEIGHT, CHART_MARGIN } from "./chart-style";

const COLOR = "var(--chart-1)";

interface StatsChartProps {
  stats: DashboardStats | undefined;
  loading: boolean;
  failed: boolean;
  onRetry: () => void;
  className?: string;
}

/** The leak over time: contracts that ended without renewal, per quarter. */
export function LostByQuarterChart({ stats, className, ...state }: StatsChartProps) {
  const isMobile = useIsMobile();
  const running = currentQuarter(TODAY);
  const data = (stats?.lostByQuarter ?? []).map((q) => ({
    name: quarterLabel(q.quarter, true) + (q.quarter === running ? "*" : ""),
    count: q.count,
    value: q.annualValue,
  }));

  return (
    <ChartCard
      title="Contrats perdus par trimestre"
      description="Échus sans renouvellement, par trimestre de fin."
      figure={
        stats && {
          value: formatEuro(stats.lostContracts.annualValue),
          caption: `par an, ${formatCount(stats.lostContracts.count)} contrats`,
        }
      }
      table={{
        columns: ["Trimestre", "Contrats perdus", "Valeur annuelle"],
        rows: data.map((d) => [d.name, d.count, formatEuro(d.value)]),
      }}
      footnote={`* ${quarterLabel(running)} en cours, compté jusqu'au 30 novembre.`}
      className={className}
      {...state}
    >
      <BarChart
        data={data}
        xDataKey="name"
        aspectRatio="auto"
        className={CHART_HEIGHT}
        margin={CHART_MARGIN}
        barGap={0.4}
      >
        <Grid horizontal numTicksRows={4} />
        <Bar dataKey="count" fill={COLOR} lineCap={BAR_RADIUS} />
        {/* On a phone, one quarter in two: the labels would touch. */}
        <BarXAxis showAllLabels={!isMobile} maxLabels={5} />
        <ChartTooltip
          rows={(point) => [
            { color: COLOR, label: "Contrats perdus", value: Number(point.count) },
            {
              color: "transparent",
              label: "Valeur annuelle",
              value: formatEuro(Number(point.value)),
            },
          ]}
        />
      </BarChart>
    </ChartCard>
  );
}
