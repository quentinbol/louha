import { createResourceController } from "../../common/resource/resource.controller";
import { env } from "../../config/env";
import { InterventionPart } from "../../database/entities";

export const interventionPartsController = createResourceController({
  path: "/intervention-parts",
  entity: InterventionPart,
  writable: !env.READ_ONLY_IMPORT, // imported from the legacy exports
});
