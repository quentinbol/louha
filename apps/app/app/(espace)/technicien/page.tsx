import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";
import { TechnicianDayView } from "@/components/technician/technician-day-view";
import { DEMO_TECHNICIAN_REF } from "@/lib/session/roles";

export default function TechnicianPage() {
  return (
    <PageContainer>
      <PageHeader
        crumbs={[{ label: "Ma tournée" }]}
        title="Ma tournée"
        description="Les visites du jour, et si chaque client est encore sous contrat."
      />
      <TechnicianDayView technicianRef={DEMO_TECHNICIAN_REF} />
    </PageContainer>
  );
}
