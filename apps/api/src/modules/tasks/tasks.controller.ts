import { Elysia, t } from "elysia";
import { createResourceController } from "../../common/resource/resource.controller";
import { Task } from "../../database/entities";
import { getCalendar } from "./tasks.service";

/** The calendar: tasks grouped by day. Plain CRUD (filters, PATCH status…) is on /tasks. */
export const tasksCalendarController = new Elysia({ tags: ["tasks"] }).get(
  "/tasks/calendar",
  ({ query }) => getCalendar(query.from, query.to, query.status),
  {
    query: t.Object({
      from: t.String({ format: "date", description: "First day (YYYY-MM-DD)" }),
      to: t.String({ format: "date", description: "Last day (YYYY-MM-DD)" }),
      status: t.Optional(t.Union([t.Literal("a_faire"), t.Literal("fait"), t.Literal("annule")])),
    }),
    detail: { summary: "Tasks between two dates, grouped by day" },
  },
);

export const tasksController = createResourceController({
  path: "/tasks",
  entity: Task,
  search: ["title"],
  defaultSort: "dueAt",
});
