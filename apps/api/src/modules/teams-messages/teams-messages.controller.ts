import { createResourceController } from "../../common/resource/resource.controller";
import { env } from "../../config/env";
import { TeamsMessage } from "../../database/entities";

export const teamsMessagesController = createResourceController({
  path: "/teams-messages",
  entity: TeamsMessage,
  search: ["text"],
  defaultSort: "-sentAt",
  writable: !env.READ_ONLY_IMPORT, // imported from the legacy exports
});
