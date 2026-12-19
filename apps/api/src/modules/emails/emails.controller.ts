import { createResourceController } from "../../common/resource/resource.controller";
import { env } from "../../config/env";
import { Email } from "../../database/entities";

export const emailsController = createResourceController({
  path: "/emails",
  entity: Email,
  search: ["subject", "body", "fromAddress", "toAddress"],
  defaultSort: "-sentAt",
  writable: !env.READ_ONLY_IMPORT, // imported from the legacy exports
});
