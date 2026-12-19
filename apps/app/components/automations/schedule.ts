import type { Job, JobSchedule } from "@/lib/api/jobs";

/** Calendar logic of the jobs. Days are "YYYY-MM-DD" strings and times are Paris times. */

const paris = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/Paris",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/** Paris wall clock: { date: "2026-12-19", time: "07:00" }. */
export const parisClock = (moment: Date) => {
  const p = Object.fromEntries(paris.formatToParts(moment).map((part) => [part.type, part.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}` };
};

const utc = (date: string) => new Date(`${date}T00:00:00Z`);
const iso = (date: Date) => date.toISOString().slice(0, 10);

export const isDay = (value: string | null): value is string =>
  !!value &&
  /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  !Number.isNaN(utc(value).getTime()) &&
  iso(utc(value)) === value;

export const addDays = (date: string, days: number) =>
  iso(new Date(utc(date).getTime() + days * 86_400_000));

/** 1 (Monday) to 7 (Sunday). */
export const weekdayOf = (date: string) => utc(date).getUTCDay() || 7;

/** First day of the month `months` away. */
export const shiftMonth = (date: string, months: number) => {
  const first = utc(`${date.slice(0, 7)}-01`);
  first.setUTCMonth(first.getUTCMonth() + months);
  return iso(first);
};

/** The seven days of the week, from Monday. */
export const weekDays = (date: string) => {
  const monday = addDays(date, 1 - weekdayOf(date));
  return Array.from({ length: 7 }, (_, index) => addDays(monday, index));
};

/** Full weeks covering the month, with the neighbouring days that complete them. */
export const monthWeeks = (date: string) => {
  const end = shiftMonth(date, 1);
  const weeks: string[][] = [];
  for (let day = shiftMonth(date, 0); day < end; day = addDays(weeks[weeks.length - 1][6], 1)) {
    weeks.push(weekDays(day));
  }
  return weeks;
};

export const minutesOf = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));

export type DailyJob = Job & { schedule: Extract<JobSchedule, { dailyAt: string }> };
export type ContinuousJob = Job & { schedule: Extract<JobSchedule, { every: number }> };

export const isDaily = (job: Job): job is DailyJob => "dailyAt" in job.schedule;
export const isContinuous = (job: Job): job is ContinuousJob => "every" in job.schedule;

const ranOn = (job: Job, date: string) =>
  job.reportDays.includes(date) ||
  (!!job.lastRunAt && parisClock(new Date(job.lastRunAt)).date === date);

const isScheduledOn = ({ schedule, activeSince }: DailyJob, date: string) => {
  if (schedule.days && !schedule.days.includes(weekdayOf(date))) return false;
  if (!activeSince) return true;
  const since = parisClock(new Date(activeSince));
  return `${date} ${schedule.dailyAt}` >= `${since.date} ${since.time}`;
};

/** Its run of the day is ahead: one started by hand before its time does not replace it. */
const isStillToCome = (job: Job, date: string) => {
  if (!isDaily(job) || !job.lastRunAt || !isScheduledOn(job, date)) return false;
  const last = parisClock(new Date(job.lastRunAt));
  return last.date === date && last.time < job.schedule.dailyAt;
};

/** The daily jobs scheduled that day, or known to have run, in order. */
export const jobsOn = (jobs: Job[], date: string) =>
  jobs
    .filter(isDaily)
    .filter((job) => isScheduledOn(job, date) || ranOn(job, date))
    .sort((a, b) => a.schedule.dailyAt.localeCompare(b.schedule.dailyAt));

/** `past`: it was due before the last known run, and nothing says how it went. */
export type RunStatus = "planned" | "paused" | "running" | "success" | "error" | "missed" | "past";

/** What is known of a daily job on a day it is scheduled. */
export const statusOn = (job: Job, date: string, now: Date): RunStatus => {
  const today = parisClock(now).date;
  const lastRun = job.lastRunAt ? parisClock(new Date(job.lastRunAt)).date : null;
  if (job.running && date === today) return "running";
  if (date === today && job.schedulerOn && isStillToCome(job, date)) return "planned";
  if (date === lastRun) return job.lastStatus === "error" ? "error" : "success";
  if (job.reportDays.includes(date)) return "success";
  if (date < today) return lastRun && date < lastRun ? "past" : "missed";
  // Today, even once the time has passed: the scheduler catches up within a minute.
  return job.schedulerOn ? "planned" : "paused";
};

/** Day of the next run of a daily job, or null when the scheduler is off. */
export const nextRunDay = (job: DailyJob, now: Date) => {
  const today = parisClock(now).date;
  for (let offset = 0; offset <= 7; offset += 1) {
    const day = addDays(today, offset);
    if (jobsOn([job], day).length && statusOn(job, day, now) === "planned") return day;
  }
  return null;
};

/** Splits a day's jobs into side-by-side lanes when they are closer than `minutes`. */
export const laneLayout = (jobs: DailyJob[], minutes: number) => {
  const placed: { job: DailyJob; start: number; lane: number; lanes: number }[] = [];
  let cluster: typeof placed = [];
  let clusterEnd = 0;
  for (const job of jobs) {
    const start = minutesOf(job.schedule.dailyAt);
    if (start >= clusterEnd) cluster = [];
    const taken = new Set(cluster.filter((p) => p.start + minutes > start).map((p) => p.lane));
    let lane = 0;
    while (taken.has(lane)) lane += 1;
    const item = { job, start, lane, lanes: 1 };
    cluster.push(item);
    placed.push(item);
    const lanes = Math.max(...cluster.map((p) => p.lane)) + 1;
    for (const p of cluster) p.lanes = lanes;
    clusterEnd = start + minutes;
  }
  return placed;
};
