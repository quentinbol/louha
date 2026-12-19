import Link from "next/link";
import { TierBadge } from "@/components/contracts/contract-badges";
import { Marked } from "@/components/mail/marks";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { ContractCard, Fact, Facts } from "@/lib/api/brain-types";
import { type Mark, VARIABLE_FACT } from "@/lib/domain/mail-template";
import { formatDate, formatEuro } from "@/lib/format";

/** Express renewals must be proposed at least this many days before the end date. */
const NOTICE_DAYS = 30;

const formatFact = (fact: Fact) =>
  fact.kind === "montant"
    ? formatEuro(Number(fact.value))
    : fact.kind === "date"
      ? formatDate(String(fact.value))
      : String(fact.value);

function Deadline({ card }: { card: ContractCard }) {
  const { daysLeft, endDate, proposalSent } = card.status;
  if (daysLeft < 0) return <Badge variant="danger">Échu depuis {-daysLeft} j</Badge>;
  if (proposalSent) return <Badge variant="success">Proposition déjà envoyée</Badge>;
  if (daysLeft < NOTICE_DAYS)
    return <Badge variant="danger">Délai d'un mois dépassé, fin dans {daysLeft} j</Badge>;
  const sendBy = new Date(Date.parse(endDate) - NOTICE_DAYS * 86_400_000).toISOString();
  return <Badge variant="warning">À proposer avant le {formatDate(sendBy.slice(0, 10))}</Badge>;
}

interface ContractSummaryProps {
  card: ContractCard;
  facts: Facts;
  /** Contract values quoted in the email: the same color and number mark them here. */
  marks: Mark[];
}

/** Who the contract is for and the figures the email may quote, each with its source. */
export function ContractSummary({ card, facts, marks }: ContractSummaryProps) {
  const figures = Object.entries(facts).filter(([, fact]) => fact.kind !== "texte");
  const byFact = new Map(
    marks.flatMap((mark) => mark.variables.map((name) => [VARIABLE_FACT[name], mark] as const)),
  );

  return (
    <Card className="gap-4 py-4">
      <CardHeader className="px-4">
        <CardTitle className="flex flex-wrap items-center gap-2 text-lg">
          <Marked className="-mx-1 px-1" mark={byFact.get("client")}>
            {card.client.name}
          </Marked>
          <Marked className="-mx-1 px-1" mark={byFact.get("tier")}>
            <TierBadge tier={card.contract.tier} />
          </Marked>
        </CardTitle>
        <CardDescription className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <Marked className="-mx-1 px-1" mark={byFact.get("contract")}>
            <span className="font-mono text-xs">{card.contract.reference}</span>
          </Marked>
          {card.client.city && <span>· {card.client.city}</span>}
          {card.client.contact_name && (
            <span>
              ·{" "}
              <Marked className="-mx-1 px-1" mark={byFact.get("contact")}>
                {card.client.contact_name}
              </Marked>
            </span>
          )}
          <Link
            href={`/clients/${encodeURIComponent(card.client.reference)}`}
            className="text-primary hover:underline"
          >
            Fiche client
          </Link>
        </CardDescription>
        <div>
          <Deadline card={card} />
        </div>
      </CardHeader>
      <CardContent className="px-4">
        <dl className="grid grid-cols-2 gap-x-6 gap-y-3 @md:grid-cols-3 @3xl:grid-cols-4">
          {figures.map(([id, fact]) => (
            <div key={id} className="min-w-0" title={`Source : ${fact.source}`}>
              <dt className="text-xs leading-tight text-muted-foreground">{fact.label}</dt>
              <dd className="text-sm font-medium tabular-nums">
                <Marked className="-mx-1 px-1" mark={byFact.get(id)}>
                  {formatFact(fact)}
                </Marked>
              </dd>
            </div>
          ))}
        </dl>
      </CardContent>
    </Card>
  );
}
