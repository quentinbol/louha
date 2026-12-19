import { createResourceController } from "../../common/resource/resource.controller";
import { env } from "../../config/env";
import { TechnicianShift } from "../../database/entities";

export const technicianShiftsController = createResourceController({
  path: "/technician-shifts",
  entity: TechnicianShift,
  defaultSort: "-date",
  writable: !env.READ_ONLY_IMPORT, // imported from the legacy exports
});
