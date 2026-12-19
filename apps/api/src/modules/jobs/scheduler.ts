import { parisNow } from "../../common/paris-time";
import { env } from "../../config/env";
import { AppDataSource } from "../../database/data-source";
import { JobState } from "../../database/entities";

/**
 * Runs the scheduled jobs inside the API process (like the email and Teams syncs): no extra
 * service. Times are Paris time. The last run is stored, so a restart does not run a daily job twice.
 */

export type Schedule =
  | { every: number } // minutes
  | { dailyAt: string; weekdaysOnly?: boolean }; // "07:00" Paris time

export interface Job {
  name: string;
  label: string;
  schedule: Schedule;
  /** Returns a small summary stored as the job's last result. */
  run: (state: JobState) => Promise<Record<string, unknown>>;
}

const jobs = new Map<string, Job>();
const running = new Set<string>();
let timer: ReturnType<typeof setInterval> | null = null;

export const registerJob = (job: Job) => jobs.set(job.name, job);

const states = () => AppDataSource.getRepository(JobState);

const stateOf = async (name: string) =>
  (await states().findOneBy({ name })) ??
  states().create({
    name,
    cursor: null,
    lastRunAt: null,
    lastStatus: null,
    lastResult: null,
    lastError: null,
  });

const isDue = (job: Job, state: JobState, now = new Date()) => {
  const last = state.lastRunAt;
  if ("every" in job.schedule)
    return !last || now.getTime() - last.getTime() >= job.schedule.every * 60_000;
  const paris = parisNow(now);
  if (job.schedule.weekdaysOnly && paris.weekday > 5) return false;
  if (paris.time < job.schedule.dailyAt) return false;
  return !last || parisNow(last).date !== paris.date;
};

/** Runs a job now (scheduled or by hand). Never two runs of the same job at once. */
export const runJob = async (name: string) => {
  const job = jobs.get(name);
  if (!job) return null;
  if (running.has(name)) return { name, skipped: "already running" };
  running.add(name);
  const state = await stateOf(name);
  const startedAt = Date.now();
  try {
    const result = await job.run(state);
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
    await states().save(state);
    running.delete(name);
  }
  return { name, status: state.lastStatus, result: state.lastResult, error: state.lastError };
};

const tick = async () => {
  for (const job of jobs.values()) {
    if (running.has(job.name)) continue;
    const state = await stateOf(job.name);
    if (isDue(job, state)) void runJob(job.name);
  }
};

export const listJobs = async () =>
  Promise.all(
    [...jobs.values()].map(async (job) => {
      const state = await stateOf(job.name);
      return {
        name: job.name,
        label: job.label,
        schedule: job.schedule,
        running: running.has(job.name),
        enabled: env.JOBS_ENABLED,
        lastRunAt: state.lastRunAt,
        lastStatus: state.lastStatus,
        lastResult: state.lastResult,
        lastError: state.lastError,
      };
    }),
  );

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
