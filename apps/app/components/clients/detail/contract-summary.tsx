import { FileX2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import type { Client, Contract } from "@/lib/api/types";
import type { ClientStatus } from "@/lib/domain/client-status";
import { ContactStrip } from "./contact-strip";
import { ContractFacts } from "./contract-facts";

interface ContractSummaryProps {
  client: Client;
  contract?: Contract;
  status: ClientStatus;
}

/** Full-width band at the top of the client page: the contract at a glance, then the contact. */
export function ContractSummary({ client, contract, status }: ContractSummaryProps) {
  return (
    <Card className="gap-0 overflow-hidden py-0">
      {contract ? (
        <ContractFacts contract={contract} status={status} />
      ) : (
        <p className="flex items-center gap-2 px-5 py-4 text-sm text-muted-foreground">
          <FileX2 className="size-4" />
          Pas de contrat de maintenance.
        </p>
      )}
      <ContactStrip client={client} />
    </Card>
  );
}
