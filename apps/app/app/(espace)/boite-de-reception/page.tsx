import { InboxView } from "@/components/inbox/inbox-view";
import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";

export default function BoiteDeReceptionPage() {
  return (
    <PageContainer>
      <PageHeader
        crumbs={[{ label: "Boîte de réception" }]}
        title="Boîte de réception"
        description="Les messages clients restés sans réponse qui touchent un contrat, rattachés au client, avec ce que dit son contrat. Vous décidez de la réponse."
      />
      <InboxView />
    </PageContainer>
  );
}
