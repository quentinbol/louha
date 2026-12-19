import { DashboardView } from "@/components/dashboard/dashboard-view";
import { Headline } from "@/components/dashboard/headline";
import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";
import { TODAY } from "@/lib/domain/calendar";
import { formatDate } from "@/lib/format";

export default function DashboardPage() {
  return (
    <PageContainer>
      <PageHeader
        crumbs={[{ label: "Tableau de bord" }]}
        title={<Headline />}
        description={`Situation au ${formatDate(TODAY)}, Paris et Lyon. La reconduction expresse exige une proposition au moins un mois avant l'échéance : sans elle, le contrat s'arrête.`}
      />
      <DashboardView />
    </PageContainer>
  );
}
