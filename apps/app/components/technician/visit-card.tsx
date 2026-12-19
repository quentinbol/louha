"use client";

import { skipToken } from "@reduxjs/toolkit/query";
import { cn } from "cn";
import { Clock, MapPin, Wrench } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useListContractsQuery } from "@/lib/api/resources";
import type { Intervention } from "@/lib/api/types";
import { clientStatus } from "@/lib/domain/client-status";
import { INTERVENTION_TYPE } from "@/lib/domain/intervention";
import { ClientContractLine } from "./client-contract-line";

export function VisitCard({ visit }: { visit: Intervention }) {
  const type = INTERVENTION_TYPE[visit.type];
  const client = visit.client;
  const machine = visit.equipment?.type ?? visit.equipmentLabel;
  const { data } = useListContractsQuery(client ? { clientId: client.id, limit: 1 } : skipToken);
  const contract = data?.data[0];
  const status = data && clientStatus(contract);

  return (
    <Card
      className={cn("gap-0 py-0", status === "perdu" && "border-danger/40 ring-3 ring-danger-soft")}
    >
      <CardContent className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-1.5 text-base font-semibold tabular-nums">
            <Clock className="size-4 text-muted-foreground" />
            {visit.timeSlot?.replace("-", " – ") ?? "Horaire libre"}
          </span>
          <span className="flex gap-1.5">
            {visit.priority && (
              <Badge variant={visit.priority === "P1" ? "danger" : "neutral"}>
                {visit.priority}
              </Badge>
            )}
            <Badge variant={type.tone}>{type.label}</Badge>
          </span>
        </div>

        <div className="min-w-0">
          {client && (
            <Link
              href={`/clients/${client.reference}`}
              className="text-base font-semibold hover:text-primary hover:underline"
            >
              {client.name}
            </Link>
          )}
          <p className="mt-0.5 flex items-center gap-1 text-sm text-muted-foreground">
            <MapPin className="size-3.5 shrink-0" />
            {[client?.address, client?.city].filter(Boolean).join(", ")}
          </p>
        </div>

        {(machine || visit.reportedSymptom) && (
          <p className="flex gap-1.5 text-sm">
            <Wrench className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" />
            <span className="line-clamp-2">
              {machine && <span className="font-medium">{machine}</span>}
              {machine && visit.reportedSymptom && " · "}
              {visit.reportedSymptom}
            </span>
          </p>
        )}

        {/* Pinned to the bottom so cards of one row line up. */}
        <div className="mt-auto">
          {client && !status && <Skeleton className="h-12 w-full" />}
          {status && <ClientContractLine status={status} contract={contract} />}
        </div>
      </CardContent>
    </Card>
  );
}
