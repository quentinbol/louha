import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";
import { TemplatesView } from "@/components/templates/templates-view";

export default function TemplatesPage() {
  return (
    <PageContainer>
      <PageHeader
        crumbs={[{ label: "Modèles de mails" }]}
        title="Modèles de mails"
        description="Un modèle par cas : renouvellement, relance, visite à planifier, réponse à une contestation… Les variables comme {{ end_date }} sont remplies avec les chiffres du contrat quand vous partez d'un modèle."
      />
      <TemplatesView />
    </PageContainer>
  );
}
