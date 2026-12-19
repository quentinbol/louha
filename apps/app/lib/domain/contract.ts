import type { Branch, ContractTier } from "@/lib/api/types";

export const TIER_LABEL: Record<ContractTier, string> = {
  essentiel: "Essentiel",
  confort: "Confort",
  premium: "Premium",
};

export const BRANCH_LABEL: Record<Branch, string> = { paris: "Paris", lyon: "Lyon" };
