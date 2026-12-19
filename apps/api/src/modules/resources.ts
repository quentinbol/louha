import type { ObjectLiteral } from "typeorm";
import { type CrudOptions, crudController } from "../common/crud/crud.controller";
import { env } from "../config/env";
import {
  Activity,
  Call,
  Client,
  Contract,
  Document,
  Email,
  Employee,
  Equipment,
  Intervention,
  InterventionPart,
  Invoice,
  Part,
  Proposal,
  Quote,
  TeamsMessage,
  TechnicianShift,
  VanStockItem,
  WarrantyClaim,
} from "../database/entities";

/** Tables imported from the legacy exports: read-only when READ_ONLY_IMPORT=true. */
const imported = <T extends ObjectLiteral>(options: CrudOptions<T>) =>
  crudController({ ...options, writable: !env.READ_ONLY_IMPORT });

/** CRUD endpoints for every table. */
export const resources = [
  // App state: always writable.
  crudController({ path: "/proposals", entity: Proposal, defaultSort: "-createdAt" }),
  crudController({
    path: "/activities",
    entity: Activity,
    search: ["text"],
    defaultSort: "-createdAt",
  }),

  // Imported data.
  imported({
    path: "/clients",
    entity: Client,
    search: ["name", "reference", "siret", "city", "brand", "email"],
    defaultSort: "name",
  }),
  imported({
    path: "/contracts",
    entity: Contract,
    search: ["reference"],
    defaultSort: "endDate",
  }),
  imported({
    path: "/equipment",
    entity: Equipment,
    search: ["reference", "type", "brand", "model", "serialNumber"],
    defaultSort: "reference",
  }),
  imported({
    path: "/interventions",
    entity: Intervention,
    search: ["reference", "reportedSymptom", "report", "equipmentLabel"],
    defaultSort: "-scheduledDate",
  }),
  imported({ path: "/intervention-parts", entity: InterventionPart }),
  imported({
    path: "/quotes",
    entity: Quote,
    search: ["reference", "subject"],
    defaultSort: "-requestedOn",
  }),
  imported({
    path: "/invoices",
    entity: Invoice,
    search: ["reference", "clientLabel"],
    defaultSort: "-issuedOn",
  }),
  imported({
    path: "/employees",
    entity: Employee,
    search: ["firstName", "lastName", "reference", "initials", "jobTitle"],
    defaultSort: "lastName",
  }),
  imported({ path: "/technician-shifts", entity: TechnicianShift, defaultSort: "-date" }),
  imported({
    path: "/parts",
    entity: Part,
    search: ["reference", "label", "brand"],
    defaultSort: "reference",
  }),
  imported({ path: "/van-stock-items", entity: VanStockItem }),
  imported({
    path: "/warranty-claims",
    entity: WarrantyClaim,
    search: ["reference"],
    defaultSort: "-claimedOn",
  }),
  imported({
    path: "/emails",
    entity: Email,
    search: ["subject", "body", "fromAddress", "toAddress"],
    defaultSort: "-sentAt",
  }),
  imported({
    path: "/teams-messages",
    entity: TeamsMessage,
    search: ["text"],
    defaultSort: "-sentAt",
  }),
  imported({
    path: "/calls",
    entity: Call,
    search: ["callerPhone", "note"],
    defaultSort: "-calledAt",
  }),
  imported({
    path: "/documents",
    entity: Document,
    search: ["title", "content"],
    defaultSort: "slug",
  }),
];
