"use client";

import { Fragment, useState } from "react";
import { EmptyState, ErrorState } from "@/components/common/feedback";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useListInterventionsQuery } from "@/lib/api/resources";
import type { Contract } from "@/lib/api/types";
import type { ClientStatus } from "@/lib/domain/client-status";
import { ContractEndMarker, InterventionItem } from "./intervention-item";

const PREVIEW = 6;

interface InterventionsCardProps {
  clientId: string;
  contract?: Contract;
  status: ClientStatus;
}

export function InterventionsCard({ clientId, contract, status }: InterventionsCardProps) {
  const { data, isLoading, isError, refetch } = useListInterventionsQuery({
    clientId,
    include: "equipment",
    sort: "-scheduledDate",
    limit: 200,
  });
  const [expanded, setExpanded] = useState(false);

  const all = data?.data ?? [];
  const shown = expanded ? all : all.slice(0, PREVIEW);
  const ended = (status === "perdu" || status === "resilie") && contract?.endDate;
  const outside = ended ? all.filter((i) => i.scheduledDate && i.scheduledDate > ended).length : 0;
  // List is newest first: the end marker goes before the first intervention still covered.
  const covered = ended ? all.findIndex((i) => i.scheduledDate && i.scheduledDate <= ended) : -1;
  const cut = !ended || !all.length ? -1 : covered === -1 ? all.length : covered;
  const marker = ended && <ContractEndMarker endDate={ended} />;

  return (
    <Card data-compact={(data && all.length < 3) || undefined}>
      <CardHeader>
        <CardTitle>Interventions</CardTitle>
        <CardDescription>{data ? `${all.length} au total` : "Chargement"}</CardDescription>
        {outside > 0 && (
          <CardAction>
            <Badge variant="danger">{outside} hors contrat</Badge>
          </CardAction>
        )}
      </CardHeader>
      <CardContent className="flex flex-col">
        {isError && <ErrorState onRetry={refetch} />}
        {isLoading && <Skeleton className="h-40 w-full" />}
        {data && !all.length && <EmptyState title="Aucune intervention pour ce client." />}
        <ul className="divide-y">
          {shown.map((intervention, i) => (
            <Fragment key={intervention.id}>
              {i === cut && marker}
              <InterventionItem intervention={intervention} />
            </Fragment>
          ))}
          {cut === shown.length && marker}
        </ul>
        {all.length > PREVIEW && (
          <Button
            variant="ghost"
            size="sm"
            className="mt-2 self-start"
            onClick={() => setExpanded(!expanded)}
          >
            {expanded ? "Réduire" : `Voir les ${all.length} interventions`}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
