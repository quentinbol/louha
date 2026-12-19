import { ClientsView } from "@/components/clients/list/clients-view";
import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";

export default function ClientsPage() {
  return (
    <PageContainer>
      <PageHeader
        crumbs={[{ label: "Clients" }]}
        title="Clients"
        description="Les clients sous contrat de maintenance, et où en est leur contrat."
      />
      <ClientsView />
    </PageContainer>
  );
}
