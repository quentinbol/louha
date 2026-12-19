"use client";

import { cn } from "cn";
import { useMemo, useState } from "react";
import { EmptyState, ErrorState } from "@/components/common/feedback";
import { SearchInput } from "@/components/common/search-input";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  useGetLostContractsQuery,
  useGetRenewalsQuery,
  useListProposalsQuery,
} from "@/lib/api/brain";
import type { Proposal } from "@/lib/api/brain-types";
import { ContractListItem, type ContractRow } from "./contract-list-item";

type Tab = "tous" | "echeances" | "perdus";

const DESCRIPTION: Record<Tab, string> = {
  tous: "Les contrats à renouveler dans les 90 jours, puis les contrats échus sans renouvellement.",
  echeances: "Renouvellement exprès, fin dans les 90 jours : les plus urgents d'abord.",
  perdus:
    "Contrats échus sans renouvellement : les clients qui ont écrit ou qu'on visite bientôt d'abord.",
};

interface ContractListProps {
  selected: string | null;
  className?: string;
}

/** Express contracts ending within 90 days, lost contracts or both, with their proposal status. */
export function ContractList({ selected, className }: ContractListProps) {
  const renewals = useGetRenewalsQuery();
  const lost = useGetLostContractsQuery();
  const proposals = useListProposalsQuery();
  const [tab, setTab] = useState<Tab>("tous");
  const [search, setSearch] = useState("");

  const rows = useMemo(() => {
    // Proposals come newest first: keep the latest one of each contract.
    const latest = new Map<string, Proposal>();
    for (const proposal of proposals.data ?? [])
      if (!latest.has(proposal.contractId)) latest.set(proposal.contractId, proposal);

    const toRow = (
      contract: { id: string; reference: string; endDate: string; annualPrice: number },
      client: { name: string; city: string | null },
      extra: Pick<ContractRow, "days" | "risk" | "sentByEmail">,
    ): ContractRow => ({
      reference: contract.reference,
      clientName: client.name,
      city: client.city,
      endDate: contract.endDate,
      annualPrice: contract.annualPrice,
      proposal: latest.get(contract.id)?.status,
      ...extra,
    });

    const echeances = (renewals.data?.data ?? []).map((c) =>
      toRow(c, c.client, { days: c.daysLeft, risk: c.risk, sentByEmail: c.proposalSent }),
    );
    const perdus = (lost.data?.data ?? []).map((c) =>
      toRow(c, c.client, { days: -c.daysSinceEnd, sentByEmail: false }),
    );
    return { tous: [...echeances, ...perdus], echeances, perdus };
  }, [renewals.data, lost.data, proposals.data]);

  const term = search.trim().toLowerCase();
  const visible = rows[tab].filter(
    (row) =>
      !term ||
      [row.clientName, row.city, row.reference].some((value) =>
        value?.toLowerCase().includes(term),
      ),
  );

  const failed = renewals.isError || lost.isError || proposals.isError;
  const loading = renewals.isLoading || lost.isLoading || proposals.isLoading;
  const retry = () => {
    renewals.refetch();
    lost.refetch();
    proposals.refetch();
  };

  return (
    <Card
      className={cn(
        "min-w-0 gap-0 overflow-hidden py-0 lg:sticky lg:top-4 lg:max-h-[calc(100svh-2rem)]",
        className,
      )}
    >
      <div className="flex flex-wrap items-center gap-2 border-b p-3">
        <Tabs value={tab} onValueChange={(value) => setTab(value as Tab)}>
          <TabsList>
            <TabsTrigger value="tous">
              Tous
              {renewals.data && lost.data && (
                <span className="text-muted-foreground tabular-nums">{rows.tous.length}</span>
              )}
            </TabsTrigger>
            <TabsTrigger value="echeances">
              À renouveler
              {renewals.data && (
                <span className="text-muted-foreground tabular-nums">{rows.echeances.length}</span>
              )}
            </TabsTrigger>
            <TabsTrigger value="perdus">
              Perdus
              {lost.data && (
                <span className="text-muted-foreground tabular-nums">{rows.perdus.length}</span>
              )}
            </TabsTrigger>
          </TabsList>
        </Tabs>
        <SearchInput value={search} onChange={setSearch} placeholder="Client, ville ou contrat" />
      </div>
      <p className="border-b px-4 py-2 text-xs text-muted-foreground">{DESCRIPTION[tab]}</p>
      <div className="min-h-0 flex-1 overflow-y-auto">
        {failed ? (
          <div className="p-3">
            <ErrorState onRetry={retry} />
          </div>
        ) : loading ? (
          <div className="flex flex-col gap-2 p-3">
            {["a", "b", "c", "d", "e", "f"].map((key) => (
              <Skeleton key={key} className="h-14 w-full" />
            ))}
          </div>
        ) : visible.length ? (
          <ul className="divide-y">
            {visible.map((row) => (
              <ContractListItem
                key={row.reference}
                row={row}
                selected={row.reference === selected}
              />
            ))}
          </ul>
        ) : (
          <div className="p-3">
            <EmptyState title="Aucun contrat ne correspond." />
          </div>
        )}
      </div>
    </Card>
  );
}
