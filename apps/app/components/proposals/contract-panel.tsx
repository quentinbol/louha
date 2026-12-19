"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useMemo } from "react";
import { EmptyState, ErrorState } from "@/components/common/feedback";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useGetContractCardQuery, useListProposalsQuery } from "@/lib/api/brain";
import { contractFacts } from "@/lib/domain/renewal-facts";
import { ProposalEditor } from "./proposal-editor";

/** The selected contract: its figures and the email editor. */
export function ContractPanel({ reference }: { reference: string }) {
  const card = useGetContractCardQuery(reference);
  const proposals = useListProposalsQuery();
  const facts = useMemo(() => (card.data ? contractFacts(card.data) : {}), [card.data]);

  const back = (
    <Button asChild variant="ghost" size="sm" className="self-start lg:hidden">
      <Link href="/echeances" scroll={false}>
        <ArrowLeft />
        Tous les contrats
      </Link>
    </Button>
  );

  if (card.isError || proposals.isError) {
    const notFound = card.error && "status" in card.error && card.error.status === 404;
    return (
      <>
        {back}
        {notFound ? (
          <EmptyState title={`Le contrat ${reference} n'existe pas.`} />
        ) : (
          <ErrorState
            onRetry={() => {
              card.refetch();
              proposals.refetch();
            }}
          />
        )}
      </>
    );
  }

  if (!card.data || !proposals.data)
    return (
      <>
        {back}
        <Skeleton className="h-48 w-full" />
        <Skeleton className="h-96 w-full" />
      </>
    );

  const contractId = card.data.contract.id;
  const editable = proposals.data.find(
    (p) => p.contractId === contractId && (p.status === "brouillon" || p.status === "validee"),
  );

  return (
    <>
      {back}
      <ProposalEditor key={contractId} card={card.data} facts={facts} proposal={editable} />
    </>
  );
}
