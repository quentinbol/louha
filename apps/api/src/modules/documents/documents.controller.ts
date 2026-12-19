import { createResourceController } from "../../common/resource/resource.controller";
import { env } from "../../config/env";
import { Document } from "../../database/entities";

export const documentsController = createResourceController({
  path: "/documents",
  entity: Document,
  search: ["title", "content"],
  defaultSort: "slug",
  writable: !env.READ_ONLY_IMPORT, // imported from the legacy exports
});
