import { StatCard } from "@/components/common/stat-card";
import type { Contract } from "@/lib/api/types";
import { formatEuro } from "@/lib/format";

export function LostContractsStats({ contracts }: { contracts: Contract[] }) {
  const revenue = contracts.reduce((sum, c) => sum + c.annualPrice, 0);
  const thisYear = contracts.filter((c) => c.endDate?.startsWith("2026")).length;
  const average = contracts.length ? revenue / contracts.length : 0;

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <StatCard label="Contrats perdus" value={contracts.length} />
      <StatCard
        label="Chiffre d'affaires perdu"
        value={formatEuro(revenue)}
        hint="par an, montant des contrats"
        emphasis
      />
      <StatCard label="Montant moyen" value={formatEuro(average)} hint="par contrat et par an" />
      <StatCard label="Perdus en 2026" value={thisYear} hint="échéance en 2026" />
    </div>
  );
}
