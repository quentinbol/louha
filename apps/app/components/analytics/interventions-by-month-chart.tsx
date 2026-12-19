"use client";

import { useMemo } from "react";
import { Area } from "@/components/charts/area";
import { AreaChart } from "@/components/charts/area-chart";
import { Grid } from "@/components/charts/grid";
import { ChartTooltip } from "@/components/charts/tooltip";
import { XAxis } from "@/components/charts/x-axis";
import { formatCount } from "@/components/dashboard/renewal-figures";
import { useGetInterventionsByMonthQuery } from "@/lib/api/analytics";
import { ChartCard } from "./chart-card";
import { CHART_HEIGHT, CHART_MARGIN } from "./chart-style";

const SERIES = [
  { key: "depannage", label: "Dépannages", color: "var(--chart-1)" },
  { key: "preventive", label: "Visites préventives", color: "var(--chart-2)" },
] as const;

const month = new Intl.DateTimeFormat("fr-FR", {
  month: "short",
  year: "2-digit",
  timeZone: "UTC",
});

/** Repairs against the preventive visits that contracts promise, over the last twelve months. */
export function InterventionsByMonthChart({ className }: { className?: string }) {
  const { data, isLoading, isError, refetch } = useGetInterventionsByMonthQuery();
  const points = useMemo(
    () => (data ?? []).map((m) => ({ ...m, date: new Date(`${m.month}T00:00:00Z`) })),
    [data],
  );
  const labels = points.map((p) => month.format(p.date));
  const [repairs, preventive] = SERIES.map(({ key }) => points.reduce((sum, p) => sum + p[key], 0));

  return (
    <ChartCard
      title="Interventions sur 12 mois"
      description="Dépannages et visites préventives planifiés chaque mois, Paris et Lyon."
      figure={
        data && {
          value: formatCount(repairs),
          caption: `dépannages pour ${formatCount(preventive)} préventives`,
        }
      }
      legend={SERIES.map(({ label, color }) => ({ label, color }))}
      loading={isLoading}
      failed={isError}
      onRetry={refetch}
      table={{
        columns: ["Mois", ...SERIES.map((s) => s.label)],
        rows: points.map((p, i) => [labels[i], p.depannage, p.preventive]),
      }}
      className={className}
    >
      <AreaChart
        data={points}
        aspectRatio="auto"
        className={CHART_HEIGHT}
        // Room for the first and last month labels, centered on the edges.
        margin={{ ...CHART_MARGIN, left: 24, right: 24 }}
      >
        <Grid horizontal numTicksRows={4} />
        {SERIES.map(({ key, color }) => (
          <Area
            key={key}
            dataKey={key}
            fill={color}
            stroke={color}
            strokeWidth={2}
            fillOpacity={0.2}
          />
        ))}
        <XAxis labels={labels} tickMode="data" />
        <ChartTooltip
          dateLabels={labels}
          rows={(point) =>
            SERIES.map(({ key, label, color }) => ({
              color,
              label,
              value: formatCount(Number(point[key])),
            }))
          }
        />
      </AreaChart>
    </ChartCard>
  );
}
