import { activitiesController } from "./activities/activities.controller";
import { callsController } from "./calls/calls.controller";
import { clientsController } from "./clients/clients.controller";
import { contractsController } from "./contracts/contracts.controller";
import { documentsController } from "./documents/documents.controller";
import { emailsController } from "./emails/emails.controller";
import { employeesController } from "./employees/employees.controller";
import { equipmentController } from "./equipment/equipment.controller";
import { interventionPartsController } from "./intervention-parts/intervention-parts.controller";
import { interventionsController } from "./interventions/interventions.controller";
import { invoicesController } from "./invoices/invoices.controller";
import { partsController } from "./parts/parts.controller";
import { proposalsController } from "./proposals/proposals.controller";
import { quotesController } from "./quotes/quotes.controller";
import { tasksCalendarController, tasksController } from "./tasks/tasks.controller";
import { teamsMessagesController } from "./teams-messages/teams-messages.controller";
import { technicianShiftsController } from "./technician-shifts/technician-shifts.controller";
import { vanStockItemsController } from "./van-stock-items/van-stock-items.controller";
import { warrantyClaimsController } from "./warranty-claims/warranty-claims.controller";

/** REST resources, one module per table. */
export const resources = [
  proposalsController,
  tasksCalendarController,
  tasksController,
  activitiesController,
  clientsController,
  contractsController,
  equipmentController,
  interventionsController,
  interventionPartsController,
  quotesController,
  invoicesController,
  employeesController,
  technicianShiftsController,
  partsController,
  vanStockItemsController,
  warrantyClaimsController,
  emailsController,
  teamsMessagesController,
  callsController,
  documentsController,
];
