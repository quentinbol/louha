import { badRequest, notFound } from "../../common/http-error";
import { env } from "../../config/env";
import { AppDataSource } from "../../database/data-source";
import { JobState } from "../../database/entities";
import type { Owner } from "../ai/conversations.service";
import { reportDays } from "./reports";
import { isDue, type Schedule } from "./schedule";

/**
 * Runs the scheduled jobs inside the API process (like the email and Teams syncs): no extra
 * service. Times are Paris time. The last run is stored, so a restart does not run a daily job twice.
 */

export interface Job {
  name: string;
  label: string;
  schedule: Schedule;
  /** Only for the automations written in the app (automations.service.ts). */
  instructions?: string;
  /**
   * Returns a small summary stored as the job's last result. `requestedBy`: who started it by hand
   * in the app, and gets the outcome as a conversation (notify.ts).
   */
  run: (state: JobState, requestedBy?: Owner) => Promise<Record<string, unknown>>;
}

const jobs = new Map<string, Job>();
const running = new Set<string>();
let timer: ReturnType<typeof setInterval> | null = null;

export const registerJob = (job: Job) => jobs.set(job.name, job);
export const unregisterJob = (name: string) => jobs.delete(name);
export const getJob = (name: string) => jobs.get(name);

const states = () => AppDataSource.getRepository(JobState);

const stateOf = async (name: string) =>
  (await states().findOneBy({ name })) ??
  states().create({
    name,
    enabled: true,
    activeSince: null,
    schedule: null,
    cursor: null,
    lastRunAt: null,
    lastStatus: null,
    lastResult: null,
    lastError: null,
  });

/** Runs a job now (scheduled or by hand). Never two runs of the same job at once. */
export const runJob = async (name: string, requestedBy?: Owner) => {
  const job = jobs.get(name);
  if (!job) return null;
  if (running.has(name)) return { name, skipped: "already running" };
  running.add(name);
  const state = await stateOf(name);
  const startedAt = Date.now();
  try {
    const result = await job.run(state, requestedBy);
    Object.assign(state, {
      lastRunAt: new Date(),
      lastStatus: "ok",
      lastResult: { ...result, durationMs: Date.now() - startedAt },
      lastError: null,
    });
    console.log(`[jobs] ${name}: ${JSON.stringify(result)}`);
  } catch (error) {
    Object.assign(state, {
      lastRunAt: new Date(),
      lastStatus: "error",
      lastError: error instanceof Error ? error.message : String(error),
    });
    console.error(`[jobs] ${name} failed: ${state.lastError}`);
  } finally {
    // Not `enabled`, `activeSince` or `schedule`: they may have changed in the app during the run.
    const { cursor, lastRunAt, lastStatus, lastResult, lastError } = state;
    if (jobs.has(name)) {
      await states().upsert(
        { name, cursor, lastRunAt, lastStatus, lastResult: lastResult as object, lastError },
        ["name"],
      );
    }
    running.delete(name);
  }
  return { name, status: state.lastStatus, result: state.lastResult, error: state.lastError };
};

/** Starts a job without waiting: a run with Claude can outlast an HTTP request. */
export const startJob = (name: string, requestedBy: Owner) => {
  if (!jobs.has(name)) throw notFound(`Unknown job ${name}`);
  if (running.has(name)) return { name, started: false };
  // `running` is set before this returns: GET /jobs shows it at once.
  void runJob(name, requestedBy).catch((e) => console.error(`[jobs] ${name} crashed:`, e));
  return { name, started: true };
};

const tick = async () => {
  for (const job of jobs.values()) {
    if (running.has(job.name)) continue;
    const state = await stateOf(job.name);
    if (state.enabled && isDue(state.schedule ?? job.schedule, state)) void runJob(job.name);
  }
};

export const setJobEnabled = async (name: string, enabled: boolean) => {
  if (!jobs.has(name)) throw notFound(`Unknown job ${name}`);
  await states().upsert({ name, enabled, ...(enabled && { activeSince: new Date() }) }, ["name"]);
  return { name, enabled };
};

/** Moves a built-in job. An automation keeps its schedule in its own row (updateAutomation). */
export const setJobSchedule = async (name: string, schedule: Schedule) => {
  const job = jobs.get(name);
  if (!job) throw notFound(`Unknown job ${name}`);
  if (job.instructions) throw badRequest(`${name} is an automation: use PUT /jobs/${name}`);
  if ("every" in schedule !== "every" in job.schedule) {
    throw badRequest(
      `${name} ${"every" in job.schedule ? "repeats: send `every`" : "is daily: send `dailyAt` and `days`"}`,
    );
  }
  await states().upsert({ name, schedule, activeSince: new Date() }, ["name"]);
  return { name, schedule };
};

export const listJobs = async () => {
  const days = await reportDays();
  return Promise.all(
    [...jobs.values()].map(async (job) => {
      // Read first: a run that ends meanwhile must not look finished with its old result.
      const isRunning = running.has(job.name);
      const state = await stateOf(job.name);
      return {
        name: job.name,
        label: job.label,
        schedule: state.schedule ?? job.schedule,
        running: isRunning,
        /** The person's own text, for an automation written in the app. */
        instructions: job.instructions ?? null,
        /** false: turned off in the app. */
        enabled: state.enabled,
        /** false: no job runs by itself on this server. */
        schedulerOn: env.JOBS_ENABLED,
        activeSince: state.activeSince,
        /** Days (Paris time) with a text to read, see /jobs/:name/reports/:date. */
        reportDays: days.get(job.name) ?? [],
        lastRunAt: state.lastRunAt,
        lastStatus: state.lastStatus,
        lastResult: state.lastResult,
        lastError: state.lastError,
      };
    }),
  );
};

export const startScheduler = () => {
  if (!env.JOBS_ENABLED || timer) return;
  timer = setInterval(
    () => void tick().catch((e) => console.error("[jobs] tick failed:", e)),
    60_000,
  );
  void tick().catch((e) => console.error("[jobs] tick failed:", e));
  console.log(`[jobs] scheduler on: ${[...jobs.keys()].join(", ")}`);
};

export const stopScheduler = () => {
  if (timer) clearInterval(timer);
  timer = null;
};
