import { createResourceController } from "../../common/resource/resource.controller";
import { env } from "../../config/env";
import { WarrantyClaim } from "../../database/entities";

export const warrantyClaimsController = createResourceController({
  path: "/warranty-claims",
  entity: WarrantyClaim,
  search: ["reference"],
  defaultSort: "-claimedOn",
  writable: !env.READ_ONLY_IMPORT, // imported from the legacy exports
});
