import { Elysia, t } from "elysia";
import { notFound } from "../../common/http-error";
import { listJobs, runJob } from "./scheduler";

export const jobsController = new Elysia({ prefix: "/jobs", tags: ["jobs"] })
  .get("/", () => listJobs(), {
    detail: { summary: "Scheduled jobs: schedule, last run, last result" },
  })
  .post(
    "/:name/run",
    async ({ params }) => {
      const result = await runJob(params.name);
      if (!result) throw notFound(`Unknown job ${params.name}`);
      return result;
    },
    {
      params: t.Object({ name: t.String() }),
      detail: { summary: "Run a job now (it waits for the result)" },
    },
  );
