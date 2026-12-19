export const BRANCHES = ["paris", "lyon"] as const;
export type Branch = (typeof BRANCHES)[number];

/** admin = Administrateur (manages the accounts), user = Utilisateur. */
export const USER_ROLES = ["admin", "user"] as const;
export type UserRole = (typeof USER_ROLES)[number];
