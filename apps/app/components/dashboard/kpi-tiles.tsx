import { StatCard } from "@/components/common/stat-card";
import type { DashboardStats, UpcomingRenewal } from "@/lib/api/dashboard-types";
import { formatEuro } from "@/lib/format";
import { formatCount as n, renewalFigures } from "./renewal-figures";

interface KpiTilesProps {
  stats: DashboardStats;
  renewals: UpcomingRenewal[];
}

/** The four figures the manager acts on, from /brain/stats and /brain/echeances. */
export function KpiTiles({ stats, renewals }: KpiTilesProps) {
  const upcoming = stats.upcomingRenewals90Days;
  const lost = stats.lostContracts;
  const { overdue, lapsed, preventivesLate } = renewalFigures(renewals);

  return (
    <section aria-label="Chiffres clés" className="grid grid-cols-2 gap-3 @4xl:grid-cols-4">
      <StatCard
        label="Échéances sous 90 jours"
        value={n(upcoming.count)}
        hint={`${formatEuro(upcoming.annualValue)} par an, ${n(upcoming.withoutProposal)} sans proposition`}
      />
      <StatCard
        label="Déjà hors délai"
        value={n(overdue)}
        emphasis={overdue > 0}
        hint={`moins d'un mois pour proposer${lapsed ? `, dont ${n(lapsed)} déjà échus` : ""}`}
      />
      <StatCard
        label="Échus non renouvelés"
        value={n(lost.count)}
        hint={`${formatEuro(lost.annualValue)} par an perdus, ${n(lost.stillCallingForRepairs)} encore dépannés hors contrat`}
      />
      <StatCard
        label="Préventives en retard"
        value={n(preventivesLate)}
        hint={`parmi les ${n(renewals.length)} échéances sous 90 jours`}
      />
    </section>
  );
}
