export const BRANCHES = ["paris", "lyon"] as const;
export type Branch = (typeof BRANCHES)[number];

/** admin = Administrateur (manages the accounts), user = Utilisateur. */
export const USER_ROLES = ["admin", "user"] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const EMAIL_TEMPLATE_TYPES = ["renewal"] as const;
export type EmailTemplateType = (typeof EMAIL_TEMPLATE_TYPES)[number];
