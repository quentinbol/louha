import { createResourceController } from "../../common/resource/resource.controller";
import { env } from "../../config/env";
import { Intervention } from "../../database/entities";

export const interventionsController = createResourceController({
  path: "/interventions",
  entity: Intervention,
  search: ["reference", "reportedSymptom", "report", "equipmentLabel"],
  defaultSort: "-scheduledDate",
  writable: !env.READ_ONLY_IMPORT, // imported from the legacy exports
});
