import { createResourceController } from "../../common/resource/resource.controller";
import { env } from "../../config/env";
import { Contract } from "../../database/entities";

export const contractsController = createResourceController({
  path: "/contracts",
  entity: Contract,
  search: ["reference"],
  defaultSort: "endDate",
  writable: !env.READ_ONLY_IMPORT, // imported from the legacy exports
});
