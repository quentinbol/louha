import { PageContainer } from "@/components/layout/page-container";
import { TechnicianDayView } from "@/components/technician/technician-day-view";
import { DEMO_TECHNICIAN_REF } from "@/lib/session/roles";

export default function TechnicianPage() {
  return (
    <PageContainer>
      <TechnicianDayView technicianRef={DEMO_TECHNICIAN_REF} />
    </PageContainer>
  );
}
