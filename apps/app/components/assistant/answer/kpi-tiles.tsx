import { cn } from "cn";
import { TONE_TEXT, ToneDot } from "@/components/common/tone-dot";
import type { Kpi } from "./blocks";

/** Two to four key figures, side by side. */
export function KpiTiles({ kpis }: { kpis: Kpi[] }) {
  return (
    <dl
      className={cn(
        "grid grid-cols-2 gap-2.5",
        kpis.length === 1 && "grid-cols-1",
        kpis.length === 3 && "@lg:grid-cols-3",
        kpis.length === 4 && "@2xl:grid-cols-4",
      )}
    >
      {kpis.map((kpi) => (
        <div key={kpi.label} className="rounded-xl border bg-card px-3.5 py-3 shadow-sm">
          <dt className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            {kpi.tone !== "neutral" && <ToneDot tone={kpi.tone} className="size-1.5" />}
            {kpi.label}
          </dt>
          <dd
            className={cn(
              "mt-1 text-xl font-semibold tracking-[-0.02em] text-foreground",
              kpi.tone === "danger" && TONE_TEXT.danger,
            )}
          >
            {kpi.value}
          </dd>
          {kpi.hint && (
            <dd className="mt-0.5 text-xs leading-snug text-muted-foreground">{kpi.hint}</dd>
          )}
        </div>
      ))}
    </dl>
  );
}
