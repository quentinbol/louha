import { ClientDetailView } from "@/components/clients/detail/client-detail-view";
import { PageContainer } from "@/components/layout/page-container";
import { currentRole } from "@/lib/session/session";

export default async function ClientPage({ params }: { params: Promise<{ ref: string }> }) {
  const { ref } = await params;
  const parent =
    (await currentRole()) === "technicien"
      ? { label: "Ma tournée", href: "/technicien" }
      : { label: "Clients", href: "/clients" };

  return (
    <PageContainer>
      <ClientDetailView reference={decodeURIComponent(ref)} parent={parent} />
    </PageContainer>
  );
}
