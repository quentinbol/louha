"use client";

import { cn } from "cn";
import { MailCheck } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Card } from "@/components/ui/card";
import { ContractList } from "./contract-list";
import { ContractPanel } from "./contract-panel";

/**
 * List on the left, selected contract on the right (?contrat=<reference>, so other pages can
 * link here). On small screens one of the two shows at a time.
 */
export function RenewalsView() {
  const selected = useSearchParams().get("contrat");

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
      <ContractList selected={selected} className={cn(selected && "max-lg:hidden")} />
      <div className={cn("@container flex min-w-0 flex-col gap-6", !selected && "max-lg:hidden")}>
        {selected ? (
          <ContractPanel key={selected} reference={selected} />
        ) : (
          <Card className="min-h-96 items-center justify-center gap-2 p-8 text-center lg:sticky lg:top-4 lg:h-[calc(100svh-2rem)]">
            <MailCheck className="size-6 text-muted-foreground" />
            <p className="font-medium">Choisissez un contrat dans la liste</p>
            <p className="max-w-sm text-sm text-muted-foreground">
              Ses chiffres et le mail au client, à écrire ou à partir d'un modèle, s'affichent ici.
            </p>
          </Card>
        )}
      </div>
    </div>
  );
}
