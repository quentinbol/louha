import { createResourceController } from "../../common/resource/resource.controller";
import { env } from "../../config/env";
import { Quote } from "../../database/entities";

export const quotesController = createResourceController({
  path: "/quotes",
  entity: Quote,
  search: ["reference", "subject"],
  defaultSort: "-requestedOn",
  writable: !env.READ_ONLY_IMPORT, // imported from the legacy exports
});
