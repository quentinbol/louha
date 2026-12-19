/*
 * Vue « Contrats perdus », mise de côté pour l'instant (pas supprimée).
 * Le dossier commence par « _ » : Next.js ne crée pas de route pour lui.
 * Pour la réactiver : renommer le dossier en « perdus » et décommenter son entrée dans
 * components/layout/nav.ts. Ses composants sont dans components/contracts/lost.
 */
import { LostContractsView } from "@/components/contracts/lost/lost-contracts-view";
import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";

export default function LostContractsPage() {
  return (
    <PageContainer>
      <PageHeader
        crumbs={[{ label: "Contrats" }, { label: "Contrats perdus" }]}
        title="Contrats perdus"
        description="Contrats arrivés à échéance sans être renouvelés. Le client n'est plus couvert."
      />
      <LostContractsView />
    </PageContainer>
  );
}
