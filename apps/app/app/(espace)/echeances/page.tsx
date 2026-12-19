import { Suspense } from "react";
import { PageContainer } from "@/components/layout/page-container";
import { RenewalsView } from "@/components/proposals/renewals-view";
import { Skeleton } from "@/components/ui/skeleton";

export default function EcheancesPage() {
  return (
    <PageContainer>
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <RenewalsView />
      </Suspense>
    </PageContainer>
  );
}
