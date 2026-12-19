export type Role = "gestionnaire" | "technicien";

export const ROLE_COOKIE = "louha-role";
/** API token (JWT). httpOnly: only the server reads it, see app/api/[...path]/route.ts. */
export const TOKEN_COOKIE = "louha-token";

/** API accounts are not linked to employees: the technician space shows this technician's round. */
export const DEMO_TECHNICIAN_REF = "E094";

interface RoleConfig {
  label: string;
  description: string;
  home: string;
  /** Pages this role may open; "/x/*" means every page under /x. */
  pages: string[];
}

export const ROLES: Record<Role, RoleConfig> = {
  gestionnaire: {
    label: "Gestionnaire contrats",
    description: "Suivre les clients et faire renouveler leurs contrats.",
    home: "/tableau-de-bord",
    pages: [
      "/tableau-de-bord",
      "/boite-de-reception",
      "/echeances",
      "/modeles",
      "/analytique",
      "/clients",
      "/clients/*",
      "/assistant",
    ],
  },
  technicien: {
    label: "Technicien",
    description: "Voir sa tournée et savoir si chaque client est encore sous contrat.",
    home: "/technicien",
    pages: ["/technicien", "/clients/*", "/assistant"],
  },
};

export const isRole = (value: unknown): value is Role =>
  typeof value === "string" && Object.hasOwn(ROLES, value);

export const canOpen = (role: Role, pathname: string) =>
  ROLES[role].pages.some((page) =>
    page.endsWith("/*") ? pathname.startsWith(page.slice(0, -1)) : pathname === page,
  );
