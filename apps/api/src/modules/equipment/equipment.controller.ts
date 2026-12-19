import { createResourceController } from "../../common/resource/resource.controller";
import { env } from "../../config/env";
import { Equipment } from "../../database/entities";

export const equipmentController = createResourceController({
  path: "/equipment",
  entity: Equipment,
  search: ["reference", "type", "brand", "model", "serialNumber"],
  defaultSort: "reference",
  writable: !env.READ_ONLY_IMPORT, // imported from the legacy exports
});
