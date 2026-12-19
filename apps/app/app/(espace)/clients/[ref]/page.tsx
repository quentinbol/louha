import { ClientDetailView } from "@/components/clients/detail/client-detail-view";
import { PageContainer } from "@/components/layout/page-container";

export default async function ClientPage({ params }: { params: Promise<{ ref: string }> }) {
  const { ref } = await params;

  return (
    <PageContainer>
      <ClientDetailView
        reference={decodeURIComponent(ref)}
        parent={{ label: "Clients", href: "/clients" }}
      />
    </PageContainer>
  );
}
