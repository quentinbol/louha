import { crudController } from "../common/crud/crud.controller";
import {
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
  Quote,
  TeamsMessage,
  TechnicianShift,
  VanStockItem,
  WarrantyClaim,
} from "../database/entities";

/** CRUD endpoints for every table. */
export const resources = [
  crudController({
    path: "/clients",
    entity: Client,
    search: ["name", "reference", "siret", "city", "brand", "email"],
    defaultSort: "name",
  }),
  crudController({
    path: "/contracts",
    entity: Contract,
    search: ["reference"],
    defaultSort: "endDate",
  }),
  crudController({
    path: "/equipment",
    entity: Equipment,
    search: ["reference", "type", "brand", "model", "serialNumber"],
    defaultSort: "reference",
  }),
  crudController({
    path: "/interventions",
    entity: Intervention,
    search: ["reference", "reportedSymptom", "report", "equipmentLabel"],
    defaultSort: "-scheduledDate",
  }),
  crudController({ path: "/intervention-parts", entity: InterventionPart }),
  crudController({
    path: "/quotes",
    entity: Quote,
    search: ["reference", "subject"],
    defaultSort: "-requestedOn",
  }),
  crudController({
    path: "/invoices",
    entity: Invoice,
    search: ["reference", "clientLabel"],
    defaultSort: "-issuedOn",
  }),
  crudController({
    path: "/employees",
    entity: Employee,
    search: ["firstName", "lastName", "reference", "initials", "jobTitle"],
    defaultSort: "lastName",
  }),
  crudController({ path: "/technician-shifts", entity: TechnicianShift, defaultSort: "-date" }),
  crudController({
    path: "/parts",
    entity: Part,
    search: ["reference", "label", "brand"],
    defaultSort: "reference",
  }),
  crudController({ path: "/van-stock-items", entity: VanStockItem }),
  crudController({
    path: "/warranty-claims",
    entity: WarrantyClaim,
    search: ["reference"],
    defaultSort: "-claimedOn",
  }),
  crudController({
    path: "/emails",
    entity: Email,
    search: ["subject", "body", "fromAddress", "toAddress"],
    defaultSort: "-sentAt",
  }),
  crudController({
    path: "/teams-messages",
    entity: TeamsMessage,
    search: ["text"],
    defaultSort: "-sentAt",
  }),
  crudController({
    path: "/calls",
    entity: Call,
    search: ["callerPhone", "note"],
    defaultSort: "-calledAt",
  }),
  crudController({
    path: "/documents",
    entity: Document,
    search: ["title", "content"],
    defaultSort: "slug",
  }),
];
