import { createResourceController } from "../../common/resource/resource.controller";
import { env } from "../../config/env";
import { Client } from "../../database/entities";

export const clientsController = createResourceController({
  path: "/clients",
  entity: Client,
  search: ["name", "reference", "siret", "city", "brand", "email"],
  defaultSort: "name",
  writable: !env.READ_ONLY_IMPORT, // imported from the legacy exports
});
