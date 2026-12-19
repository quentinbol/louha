"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { useGetUpcomingRenewalsQuery } from "@/lib/api/dashboard";
import { formatCount, renewalFigures } from "./renewal-figures";

/** Page title: how many contracts already missed the one-month notice. */
export function Headline() {
  const { data, isError } = useGetUpcomingRenewalsQuery();
  if (isError) return "Tableau de bord";
  if (!data) return <Skeleton className="inline-block h-7 w-full max-w-lg align-middle" />;

  const { overdue } = renewalFigures(data.data);
  if (!overdue) return "Aucun contrat n'arrive à échéance sans proposition.";
  const plural = overdue > 1;
  return (
    <>
      <mark className="rounded-md bg-danger-soft px-1.5 text-danger">
        {formatCount(overdue)} contrat{plural && "s"}
      </mark>{" "}
      arrive{plural && "nt"} à échéance sans proposition.
    </>
  );
}
