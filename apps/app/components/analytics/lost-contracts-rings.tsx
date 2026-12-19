"use client";

import { useState } from "react";
import { Ring } from "@/components/charts/ring";
import { RingChart } from "@/components/charts/ring-chart";
import { formatCount } from "@/components/dashboard/renewal-figures";
import type { DashboardStats } from "@/lib/api/dashboard-types";
import { ChartCard } from "./chart-card";
import { CHART_HEIGHT } from "./chart-style";

const percent = (part: number, whole: number) => (whole ? Math.round((part / whole) * 100) : 0);

/** What the lost contracts have in common: no proposal sent, and clients still calling us. */
export function LostContractsRings({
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
  const lost = stats?.lostContracts;
  const rings = lost
    ? [
        {
          label: "n'avaient reçu aucune proposition",
          value: lost.withoutProposal,
          maxValue: lost.count,
          color: "var(--chart-1)",
        },
        {
          label: "sont encore dépannés après la fin",
          value: lost.stillCallingForRepairs,
          maxValue: lost.count,
          color: "var(--chart-2)",
        },
      ]
    : [];
  const [hovered, setHovered] = useState<number | null>(null);

  return (
    <ChartCard
      title="Pourquoi ils partent"
      description="Ce que les contrats perdus ont en commun."
      figure={lost && { value: formatCount(lost.count), caption: "contrats perdus" }}
      loading={loading}
      failed={failed}
      onRetry={onRetry}
      table={{
        columns: ["Contrats perdus", "Nombre", "Part"],
        rows: rings.map((r) => [r.label, r.value, `${percent(r.value, r.maxValue)} %`]),
      }}
      className={className}
    >
      <div className={`flex items-center justify-center gap-8 ${CHART_HEIGHT}`}>
        <div className="shrink-0">
          <RingChart
            data={rings}
            size={176}
            strokeWidth={14}
            ringGap={6}
            baseInnerRadius={48}
            hoveredIndex={hovered}
            onHoverChange={setHovered}
          >
            {rings.map((ring, i) => (
              <Ring key={ring.label} index={i} lineCap="round" />
            ))}
          </RingChart>
        </div>
        <ul className="flex min-w-0 flex-col gap-5">
          {rings.map((ring, i) => (
            <li
              key={ring.label}
              className="flex flex-col gap-1 transition-opacity"
              style={{ opacity: hovered === null || hovered === i ? 1 : 0.4 }}
            >
              <span className="flex items-center gap-2">
                <span
                  aria-hidden
                  className="size-2 shrink-0 rounded-full"
                  style={{ background: ring.color }}
                />
                <span className="text-2xl leading-none font-semibold tracking-[-0.02em] tabular-nums">
                  {percent(ring.value, ring.maxValue)} %
                </span>
              </span>
              <span className="text-[13px] leading-snug text-muted-foreground">
                {formatCount(ring.value)} {ring.label}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </ChartCard>
  );
}
