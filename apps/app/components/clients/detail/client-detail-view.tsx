"use client";

import { skipToken } from "@reduxjs/toolkit/query";
import { EmptyState, ErrorState } from "@/components/common/feedback";
import { Skeleton } from "@/components/ui/skeleton";
import { useGetClientQuery, useListContractsQuery } from "@/lib/api/resources";
import { clientStatus } from "@/lib/domain/client-status";
import { BRANCH_LABEL } from "@/lib/domain/contract";
import { ClientStatusBadge } from "../client-status-badge";
import { ContractSummary } from "./contract-summary";
import { EquipmentCard } from "./equipment-card";
import { InterventionsCard } from "./interventions-card";
import { MessagesCard } from "./messages-card";

export function ClientDetailView({ reference }: { reference: string }) {
  const { data: client, error, isLoading, refetch } = useGetClientQuery(reference);
  const contracts = useListContractsQuery(client ? { clientId: client.id, limit: 1 } : skipToken);

  if (isLoading || (client && !contracts.data && !contracts.isError))
    return <Skeleton className="h-96 w-full" />;
  if (error && "status" in error && error.status === 404)
    return <EmptyState title={`Le client ${reference} n'existe pas.`} />;
  if (error || contracts.isError || !client) return <ErrorState onRetry={refetch} />;

  const contract = contracts.data?.data[0];
  const status = clientStatus(contract);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <div className="min-w-0">
          <h1 className="text-lg font-semibold tracking-[-0.01em]">{client.name}</h1>
          <p className="text-sm text-muted-foreground">
            {[
              client.reference,
              client.segment,
              client.city,
              `agence ${BRANCH_LABEL[client.branch]}`,
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
        <ClientStatusBadge status={status} />
      </div>
      <ContractSummary client={client} contract={contract} status={status} />
      {/* Side by side, both cards stretch to the taller one. A card with almost nothing to show
          would leave a blank area, so it marks itself data-compact and the row stacks instead. */}
      <div className="grid gap-6 xl:grid-cols-2 xl:has-[>[data-compact]]:grid-cols-1">
        <InterventionsCard clientId={client.id} contract={contract} status={status} />
        <MessagesCard clientId={client.id} />
      </div>
      <EquipmentCard clientId={client.id} contract={contract} />
    </>
  );
}
