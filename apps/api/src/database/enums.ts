export const BRANCHES = ["paris", "lyon"] as const;
export type Branch = (typeof BRANCHES)[number];
