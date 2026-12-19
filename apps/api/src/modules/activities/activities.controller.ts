import { createResourceController } from "../../common/resource/resource.controller";
import { Activity } from "../../database/entities";

export const activitiesController = createResourceController({
  path: "/activities",
  entity: Activity,
  search: ["text"],
  defaultSort: "-createdAt",
});
