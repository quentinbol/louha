"use client";

import { EmptyState, ErrorState } from "@/components/common/feedback";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useListEquipmentQuery } from "@/lib/api/resources";
import type { Contract } from "@/lib/api/types";
import { coverage, EquipmentTile } from "./equipment-tile";

export function EquipmentCard({ clientId, contract }: { clientId: string; contract?: Contract }) {
  const { data, isLoading, isError, refetch } = useListEquipmentQuery({
    clientId,
    sort: "type",
    limit: 100,
  });
  const machines = data?.data ?? [];
  const covered = machines.filter((m) => coverage(m, contract).tone === "success").length;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Machines</CardTitle>
        <CardDescription>
          {data ? `${covered} sur ${machines.length} couvertes par le contrat` : "Chargement"}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {isError && <ErrorState onRetry={refetch} />}
        {isLoading && <Skeleton className="h-32 w-full" />}
        {data && !machines.length && <EmptyState title="Aucune machine connue pour ce client." />}
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {machines.map((machine) => (
            <EquipmentTile key={machine.id} machine={machine} contract={contract} />
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
