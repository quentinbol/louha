import { createResourceController } from "../../common/resource/resource.controller";
import { Proposal } from "../../database/entities";

export const proposalsController = createResourceController({
  path: "/proposals",
  entity: Proposal,
  defaultSort: "-createdAt",
});
