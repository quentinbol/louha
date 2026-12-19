import { cn } from "cn";
import type { CSSProperties } from "react";
import { TONE_TEXT } from "@/components/common/tone-dot";
import type { Job } from "@/lib/api/jobs";
import { longDay, relativeDay } from "./format-day";
import { jobInfo, STATUS, scheduleLabel, spokenTime } from "./job-info";
import {
  type ContinuousJob,
  type DailyJob,
  parisClock,
  type RunStatus,
  statusOn,
} from "./schedule";

/** A run the visitor clicked: `day` is null for a job that runs all day long. */
export interface Selection {
  name: string;
  day: string | null;
}

/** Planned runs are filled, runs that did not or will not happen are dashed, failures are red. */
const LOOK: Record<RunStatus, string> = {
  planned: "border-(--job)/25 bg-(--job)/10 hover:bg-(--job)/20",
  running: "border-(--job)/50 bg-(--job)/20 hover:bg-(--job)/25",
  success: "border-(--job)/25 bg-(--job)/10 hover:bg-(--job)/20",
  error: "border-danger/30 bg-danger-soft hover:border-danger/60",
  missed: "border-dashed border-muted-foreground/40 bg-card text-muted-foreground hover:bg-muted",
  paused: "border-dashed border-muted-foreground/40 bg-card text-muted-foreground hover:bg-muted",
  past: "border-border bg-muted text-muted-foreground hover:bg-secondary",
};

const colorOf = (job: Job) => ({ "--job": jobInfo(job).color }) as CSSProperties;

export function StatusIcon({ status, className }: { status: RunStatus; className?: string }) {
  const { icon: Icon, tone } = STATUS[status];
  return (
    <Icon
      aria-hidden
      className={cn(
        "size-3.5 shrink-0",
        TONE_TEXT[tone],
        status === "running" && "motion-safe:animate-spin",
        className,
      )}
    />
  );
}

interface JobEventProps {
  job: DailyJob;
  day: string;
  now: Date;
  /** One line, for the month view. */
  compact?: boolean;
  onSelect: (selection: Selection) => void;
}

export function JobEvent({ job, day, now, compact = false, onSelect }: JobEventProps) {
  const { title, icon: Icon } = jobInfo(job);
  const status = statusOn(job, day, now);
  const { label } = STATUS[status];
  const time = job.schedule.dailyAt;

  return (
    <button
      type="button"
      title={`${title} · ${time} · ${label}`}
      aria-label={`${title}, ${longDay(day)} à ${spokenTime(time)}, ${label}`}
      onClick={() => onSelect({ name: job.name, day })}
      style={colorOf(job)}
      className={cn(
        "flex w-full min-w-0 cursor-pointer rounded-md border text-left text-xs transition-colors",
        LOOK[status],
        compact
          ? "h-6 items-center gap-1 px-1"
          : "h-full flex-col justify-center gap-0.5 px-2 py-1",
      )}
    >
      {compact ? (
        <>
          <StatusIcon status={status} />
          <span className="hidden tabular-nums sm:inline">{time}</span>
          <span className="hidden truncate font-medium md:inline">{title}</span>
        </>
      ) : (
        <>
          <span className="flex min-w-0 items-center gap-1.5 font-medium">
            <Icon aria-hidden className="size-3.5 shrink-0" />
            <span className="truncate">{title}</span>
          </span>
          <span className="flex min-w-0 items-center gap-1.5">
            <StatusIcon status={status} />
            <span className="truncate tabular-nums">
              {time} · {label}
            </span>
          </span>
        </>
      )}
    </button>
  );
}

const continuousStatus = (job: ContinuousJob, today: string): [RunStatus, string] => {
  if (job.running) return ["running", "En cours"];
  if (!job.schedulerOn) return ["paused", "En pause"];
  if (!job.lastRunAt) return ["planned", "Pas encore de passage"];
  const last = parisClock(new Date(job.lastRunAt));
  const when = `${last.date === today ? "" : `${relativeDay(last.date, today)} `}à ${spokenTime(last.time)}`;
  return job.lastStatus === "error"
    ? ["error", `Échec ${when}`]
    : ["success", `Dernier passage ${when}`];
};

interface ContinuousBandProps {
  job: ContinuousJob;
  today: string;
  onSelect: (selection: Selection) => void;
}

/** A job that runs every few minutes: one band over all the days instead of 288 events a day. */
export function ContinuousBand({ job, today, onSelect }: ContinuousBandProps) {
  const { title, icon: Icon } = jobInfo(job);
  const [status, text] = continuousStatus(job, today);
  return (
    <button
      type="button"
      onClick={() => onSelect({ name: job.name, day: null })}
      style={colorOf(job)}
      className={cn(
        "flex min-h-7 w-full min-w-0 cursor-pointer flex-wrap items-center gap-x-2 gap-y-0.5 rounded-md border px-2 py-1 text-left text-xs transition-colors",
        LOOK[status],
      )}
    >
      <Icon aria-hidden className="size-3.5 shrink-0" />
      <span className="font-medium">{title}</span>
      <span className="text-muted-foreground">{scheduleLabel(job.schedule)}, jour et nuit</span>
      <span className="flex items-center gap-1.5 sm:ml-auto">
        <StatusIcon status={status} />
        {text}
      </span>
    </button>
  );
}
