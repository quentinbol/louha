import { Badge } from "@/components/ui/badge";
import type { ContractTier } from "@/lib/api/types";
import { TIER_LABEL } from "@/lib/domain/contract";

export function TierBadge({ tier }: { tier: ContractTier }) {
  return <Badge variant={tier === "premium" ? "info" : "neutral"}>{TIER_LABEL[tier]}</Badge>;
}
