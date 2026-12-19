import { createResourceController } from "../../common/resource/resource.controller";
import { env } from "../../config/env";
import { Call } from "../../database/entities";

export const callsController = createResourceController({
  path: "/calls",
  entity: Call,
  search: ["callerPhone", "note"],
  defaultSort: "-calledAt",
  writable: !env.READ_ONLY_IMPORT, // imported from the legacy exports
});
