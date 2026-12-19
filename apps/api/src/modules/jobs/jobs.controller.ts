import { Elysia, t } from "elysia";
import { notFound } from "../../common/http-error";
import { ownerOf } from "../ai/conversations.controller";
import { createAutomation, deleteAutomation, updateAutomation } from "./automations.service";
import { getReport } from "./reports";
import { listJobs, runJob, setJobEnabled, setJobSchedule, startJob } from "./scheduler";

const params = t.Object({ name: t.String() });
const daily = {
  dailyAt: t.String({ pattern: "^([01]\\d|2[0-3]):[0-5]\\d$", description: "Paris time" }),
  days: t.Array(t.Integer({ minimum: 1, maximum: 7 }), {
    minItems: 1,
    maxItems: 7,
    description: "1 (Monday) to 7 (Sunday)",
  }),
};
const automation = t.Object({
  title: t.String({ minLength: 1, maxLength: 60, pattern: "\\S" }),
  instructions: t.String({ minLength: 1, maxLength: 2000, pattern: "\\S" }),
  ...daily,
});

export const jobsController = new Elysia({ prefix: "/jobs", tags: ["jobs"] })
  .get("/", () => listJobs(), {
    detail: { summary: "Scheduled jobs: schedule, last run, last result" },
  })
  .post(
    "/",
    async ({ body, request, status }) =>
      status(201, await createAutomation(body, ownerOf(request))),
    {
      body: automation,
      detail: {
        summary: "Add an automation: each run starts an unread conversation in my chat history",
      },
    },
  )
  .put("/:name", ({ params, body }) => updateAutomation(params.name, body), {
    params,
    body: automation,
    detail: { summary: "Change an automation (not a built-in job)" },
  })
  .delete(
    "/:name",
    async ({ params, status }) => {
      await deleteAutomation(params.name);
      return status(204, null);
    },
    { params, detail: { summary: "Delete an automation and its reports, not its conversations" } },
  )
  .put("/:name/enabled", ({ params, body }) => setJobEnabled(params.name, body.enabled), {
    params,
    body: t.Object({ enabled: t.Boolean() }),
    detail: { summary: "Turn any job on or off" },
  })
  .put("/:name/schedule", ({ params, body }) => setJobSchedule(params.name, body), {
    params,
    body: t.Union([
      t.Object({ every: t.Integer({ minimum: 5, maximum: 1440, description: "Minutes" }) }),
      t.Object(daily),
    ]),
    detail: { summary: "Change when a built-in job runs" },
  })
  .get("/:name/reports/:date", ({ params }) => getReport(params.name, params.date), {
    params: t.Object({ name: t.String(), date: t.String({ format: "date" }) }),
    detail: { summary: "The text a job wrote that day (Paris time)" },
  })
  .post(
    "/:name/run",
    async ({ params, query, request, status }) => {
      if (query.background) return status(202, startJob(params.name, ownerOf(request)));
      const result = await runJob(params.name);
      if (!result) throw notFound(`Unknown job ${params.name}`);
      return result;
    },
    {
      params,
      query: t.Object({ background: t.Optional(t.BooleanString()) }),
      detail: {
        summary:
          "Run a job now and wait for the result, or `background=true`: the outcome becomes an unread conversation",
      },
    },
  );
