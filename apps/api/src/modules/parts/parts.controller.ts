import { createResourceController } from "../../common/resource/resource.controller";
import { env } from "../../config/env";
import { Part } from "../../database/entities";

export const partsController = createResourceController({
  path: "/parts",
  entity: Part,
  search: ["reference", "label", "brand"],
  defaultSort: "reference",
  writable: !env.READ_ONLY_IMPORT, // imported from the legacy exports
});
