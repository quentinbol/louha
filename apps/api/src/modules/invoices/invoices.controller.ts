import { createResourceController } from "../../common/resource/resource.controller";
import { env } from "../../config/env";
import { Invoice } from "../../database/entities";

export const invoicesController = createResourceController({
  path: "/invoices",
  entity: Invoice,
  search: ["reference", "clientLabel"],
  defaultSort: "-issuedOn",
  writable: !env.READ_ONLY_IMPORT, // imported from the legacy exports
});
