export const BRANCHES = ["paris", "lyon"] as const;
export type Branch = (typeof BRANCHES)[number];

export const USER_ROLES = ["admin", "member"] as const;
export type UserRole = (typeof USER_ROLES)[number];
