"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { TierBadge } from "@/components/contracts/contract-badges";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useGetContractCardQuery } from "@/lib/api/brain";
import type { ContractCard } from "@/lib/api/brain-types";
import { formatDate, formatEuro } from "@/lib/format";

/** Below this many days, the one-month notice for a renewal proposal is missed. */
const NOTICE_DAYS = 30;

function State({ card }: { card: ContractCard }) {
  const { daysLeft, proposalSent } = card.status;
  if (card.contract.status === "resilie") return <Badge variant="neutral">Résilié</Badge>;
  if (card.contract.status === "echu_non_renouvele" || daysLeft < 0)
    return <Badge variant="danger">Échu depuis {Math.max(0, -daysLeft)} j</Badge>;
  if (card.contract.renewal === "tacite")
    return <Badge variant="success">Reconduction tacite</Badge>;
  if (proposalSent) return <Badge variant="success">Proposition envoyée</Badge>;
  return (
    <Badge variant={daysLeft < NOTICE_DAYS ? "danger" : "warning"}>Fin dans {daysLeft} j</Badge>
  );
}

const Figure = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="min-w-0">
    <dt className="text-[11px] text-muted-foreground">{label}</dt>
    <dd className="truncate text-[13px] font-medium tabular-nums">{children}</dd>
  </div>
);

/** Figures come from the API, not from Claude's text. */
function ContractCardItem({ reference }: { reference: string }) {
  const { data: card, isError } = useGetContractCardQuery(reference);
  if (isError)
    return (
      <p className="rounded-xl border border-dashed bg-card p-4 text-xs text-muted-foreground">
        Le contrat {reference} n'a pas pu être chargé.
      </p>
    );
  if (!card) return <Skeleton className="h-40 rounded-xl" />;

  return (
    <div className="flex min-w-0 flex-col gap-3 rounded-xl border bg-card p-4 text-foreground shadow-sm">
      <div>
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-xs text-muted-foreground">{reference}</span>
          <State card={card} />
        </div>
        <Link
          href={`/clients/${encodeURIComponent(card.client.reference)}`}
          className="mt-1.5 block truncate text-sm font-semibold hover:text-primary"
        >
          {card.client.name}
        </Link>
        <p className="truncate text-xs text-muted-foreground">{card.client.city ?? "—"}</p>
      </div>
      <dl className="grid grid-cols-3 gap-3 border-t border-border-subtle pt-3">
        <Figure label="Prix annuel">{formatEuro(card.contract.annual_price)}</Figure>
        <Figure label="Échéance">{formatDate(card.status.endDate)}</Figure>
        <Figure label="Préventives">
          {card.status.preventivesDone} sur {card.status.preventivesDue}
        </Figure>
      </dl>
      <div className="mt-auto flex items-center justify-between">
        <TierBadge tier={card.contract.tier} />
        <Link
          href={`/echeances?contrat=${encodeURIComponent(reference)}`}
          className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
        >
          Ouvrir le contrat
          <ArrowRight className="size-3" />
        </Link>
      </div>
    </div>
  );
}

export function ContractCards({ references }: { references: string[] }) {
  return (
    <div className={`grid gap-2.5 ${references.length > 1 ? "@xl:grid-cols-2" : ""}`}>
      {references.map((reference) => (
        <ContractCardItem key={reference} reference={reference} />
      ))}
    </div>
  );
}
