import { createResourceController } from "../../common/resource/resource.controller";
import { env } from "../../config/env";
import { Employee } from "../../database/entities";

export const employeesController = createResourceController({
  path: "/employees",
  entity: Employee,
  search: ["firstName", "lastName", "reference", "initials", "jobTitle"],
  defaultSort: "lastName",
  writable: !env.READ_ONLY_IMPORT, // imported from the legacy exports
});
