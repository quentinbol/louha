/** Shapes returned by the Louha API (apps/api). Dates are ISO strings. */

export type Branch = "paris" | "lyon";

export interface Page<T> {
  data: T[];
  meta: { total: number; page: number; limit: number; pages: number };
}

export interface One<T> {
  data: T;
}

/** Query string of a list route: pagination, sort, relations, search, then any field filter. */
export type ListParams = {
  page?: number;
  limit?: number;
  sort?: string;
  include?: string;
  q?: string;
} & Record<string, string | number | undefined>;

interface Row {
  id: string;
  reference: string | null;
}

export interface Client extends Row {
  branch: Branch;
  name: string;
  brand: string | null;
  segment: string | null;
  address: string | null;
  postalCode: string | null;
  city: string | null;
  contactName: string | null;
  phone: string | null;
  email: string | null;
  isActive: boolean;
  customerSince: string | null;
}

export type ContractTier = "essentiel" | "confort" | "premium";
export type ContractStatus = "actif" | "echu_non_renouvele" | "resilie";

export interface Contract extends Row {
  branch: Branch;
  clientId: string;
  client?: Client;
  tier: ContractTier;
  startDate: string;
  renewal: "expresse" | "tacite";
  annualPrice: number;
  equipmentCount: number;
  endDate: string | null;
  status: ContractStatus;
  lastRenewalDate: string | null;
}

export interface Equipment extends Row {
  clientId: string;
  type: string;
  brand: string | null;
  model: string | null;
  commissionedOn: string | null;
  contractId: string | null;
  location: string | null;
}

export type InterventionType =
  "depannage" | "revisite" | "preventive" | "controle_etancheite" | "installation" | "visite_devis";

export type InterventionStatus =
  "planifiee" | "en_cours" | "en_attente_piece" | "terminee" | "client_absent" | "annulee";

export interface Employee extends Row {
  firstName: string;
  lastName: string;
  initials: string | null;
  jobTitle: string | null;
  branch: Branch | null;
  leftOn: string | null;
}

export interface Intervention extends Row {
  branch: Branch;
  clientId: string;
  client?: Client;
  equipment?: Equipment | null;
  equipmentLabel: string | null;
  contractId: string | null;
  technician?: Employee | null;
  type: InterventionType;
  status: InterventionStatus;
  priority: "P1" | "P2" | "P3" | null;
  scheduledDate: string | null;
  timeSlot: string | null;
  reportedSymptom: string | null;
  report: string | null;
}

export interface Email extends Row {
  /** inbound = written by the client, outbound = sent by Brévane. */
  direction: "inbound" | "outbound";
  clientId: string | null;
  answered: boolean | null;
  threadKey: string;
  mailbox: string;
  sentAt: string;
  fromAddress: string;
  toAddress: string;
  subject: string | null;
  body: string | null;
}
