"use client";

import { Bar } from "@/components/charts/bar";
import { BarChart } from "@/components/charts/bar-chart";
import { BarYAxis } from "@/components/charts/bar-y-axis";
import { Grid } from "@/components/charts/grid";
import { ChartTooltip } from "@/components/charts/tooltip";
import { formatCount } from "@/components/dashboard/renewal-figures";
import type { DashboardStats } from "@/lib/api/dashboard-types";
import { ChartCard } from "./chart-card";
import { BAR_RADIUS, CHART_HEIGHT } from "./chart-style";

const COLOR = "var(--chart-1)";

/** Email categories as the API sorts them. */
const CATEGORY_LABEL: Record<string, string> = {
  panne: "Panne",
  relance: "Relance",
  devis: "Demande de devis",
  demande_contrat: "Demande de contrat",
  contestation_facture: "Facture contestée",
  plus_sous_contrat: "Plus sous contrat",
  autre: "Autre",
};

/** Every unanswered customer email, by reason. */
export function InboxByCategoryChart({
  stats,
  loading,
  failed,
  onRetry,
  className,
}: {
  stats: DashboardStats | undefined;
  loading: boolean;
  failed: boolean;
  onRetry: () => void;
  className?: string;
}) {
  const data = (stats?.unansweredInbox ?? []).map((c) => ({
    name: CATEGORY_LABEL[c.category] ?? c.category,
    count: c.unanswered,
  }));
  const total = data.reduce((sum, d) => sum + d.count, 0);

  return (
    <ChartCard
      title="Emails sans réponse"
      description="Emails clients restés sans réponse, par motif."
      figure={stats && { value: formatCount(total), caption: "emails en attente" }}
      loading={loading}
      failed={failed}
      onRetry={onRetry}
      table={{
        columns: ["Motif", "Emails sans réponse"],
        rows: data.map((d) => [d.name, d.count]),
      }}
      footnote="La boîte de réception n'affiche que les emails liés à un contrat."
      className={className}
    >
      <BarChart
        data={data}
        xDataKey="name"
        orientation="horizontal"
        aspectRatio="auto"
        className={CHART_HEIGHT}
        barGap={0.35}
        margin={{ top: 4, right: 8, bottom: 4, left: 132 }}
      >
        <Grid vertical horizontal={false} numTicksColumns={4} />
        <Bar dataKey="count" fill={COLOR} lineCap={BAR_RADIUS} />
        <BarYAxis showAllLabels />
        <ChartTooltip
          rows={(point) => [
            { color: COLOR, label: "Sans réponse", value: formatCount(Number(point.count)) },
          ]}
        />
      </BarChart>
    </ChartCard>
  );
}
