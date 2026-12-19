import { cn } from "cn";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { DashboardStats, RenewalRate } from "@/lib/api/dashboard-types";
import { formatCount as n } from "./renewal-figures";

/** Renewal rate with and without a proposal: the reason to send them. */
export function RenewalRateCard({ stats }: { stats: DashboardStats }) {
  const { withProposal, withoutProposal } = stats.renewalRate;
  const ratio =
    withProposal.rate && withoutProposal.rate
      ? Math.round(withProposal.rate / withoutProposal.rate)
      : 0;

  return (
    <Card className="gap-4">
      <CardHeader>
        <CardTitle>Pourquoi relancer</CardTitle>
        <CardDescription>
          {ratio >= 2
            ? `Un client qui reçoit la proposition renouvelle ${ratio} fois plus souvent.`
            : "Taux de renouvellement selon qu'une proposition a été envoyée ou non."}
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-5 @2xl:grid-cols-2 @2xl:gap-10">
        <RateBar label="Proposition reçue" value={withProposal} strong />
        <RateBar label="Aucune proposition" value={withoutProposal} />
      </CardContent>
      <p className="px-6 text-xs text-muted-foreground">
        Échéances passées, contrats perdus ou renouvelés. Sources : {stats.sources.contracts},{" "}
        {stats.sources.proposals}.
      </p>
    </Card>
  );
}

function RateBar({
  label,
  value,
  strong,
}: {
  label: string;
  value: RenewalRate;
  strong?: boolean;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-sm font-medium">{label}</span>
        <span className="text-xl font-semibold tabular-nums">
          {value.rate === null ? "—" : `${Math.round(value.rate)} %`}
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-muted">
        <div
          className={cn("h-full rounded-full", strong ? "bg-primary" : "bg-muted-foreground/40")}
          style={{ width: `${value.rate ?? 0}%` }}
        />
      </div>
      <p className="text-xs text-muted-foreground tabular-nums">
        {n(value.renewed)} renouvelés sur {n(value.terms)}
      </p>
    </div>
  );
}
