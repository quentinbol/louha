import { registerAutomations } from "./automations.service";
import { messageDeadlinesJob } from "./message-deadlines.job";
import { morningBriefJob } from "./morning-brief.job";
import { renewalDraftsJob } from "./renewal-drafts.job";
import { registerJob, startScheduler, stopScheduler } from "./scheduler";

export { jobsController } from "./jobs.controller";

export const startJobs = async () => {
  for (const job of [renewalDraftsJob, messageDeadlinesJob, morningBriefJob]) registerJob(job);
  await registerAutomations();
  startScheduler();
};

export const stopJobs = stopScheduler;
