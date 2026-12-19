"use client";

import { cn } from "cn";
import { useEffect, useRef } from "react";
import type { Job } from "@/lib/api/jobs";
import { longDay, shortWeekday } from "./format-day";
import { ContinuousBand, JobEvent, type Selection } from "./job-event";
import {
  isContinuous,
  isDaily,
  jobsOn,
  laneLayout,
  minutesOf,
  weekDays,
  weekdayOf,
} from "./schedule";

const HOUR = 96;
/** Width of the hours column (3.5rem), which stays in view. */
const GUTTER = 56;
const EVENT = 46;
const EVENT_MINUTES = (EVENT / HOUR) * 60;
const HOURS = Array.from({ length: 24 }, (_, hour) => hour);
const COLUMNS = "grid grid-cols-[3.5rem_repeat(7,minmax(0,1fr))]";

const offset = (minutes: number) => (minutes / 60) * HOUR;

export interface CalendarViewProps {
  jobs: Job[];
  /** Any day of the period shown. */
  day: string;
  now: Date;
  today: string;
  onSelect: (selection: Selection) => void;
}

export function WeekView({
  jobs,
  day,
  now,
  today,
  time,
  onSelect,
}: CalendarViewProps & { time: string }) {
  const scroller = useRef<HTMLDivElement>(null);
  const days = weekDays(day);
  const continuous = jobs.filter(isContinuous);
  const first = Math.min(...jobs.filter(isDaily).map((job) => minutesOf(job.schedule.dailyAt)));

  // Open on the first job of the day rather than on an empty night, and on today when the
  // screen is too narrow for the whole week.
  useEffect(() => {
    const box = scroller.current;
    if (!box) return;
    const column = box.querySelector<HTMLElement>("[data-today]");
    box.scrollTo({
      top: Number.isFinite(first) ? offset(first - 45) : 0,
      left: column ? column.offsetLeft - GUTTER : 0,
    });
  }, [first]);

  return (
    <div ref={scroller} className="min-h-0 flex-1 overflow-auto bg-card">
      <div className="min-w-[56rem]">
        <div className="sticky top-0 z-20 border-b bg-card">
          <div className={COLUMNS}>
            <span className="sticky left-0 bg-card" />
            {days.map((date) => (
              <div
                key={date}
                className="flex items-center justify-center gap-2 border-l border-border-subtle py-2.5"
              >
                <span className="text-xs text-muted-foreground">{shortWeekday(date)}</span>
                <time
                  dateTime={date}
                  aria-current={date === today ? "date" : undefined}
                  className={cn(
                    "grid size-7 place-items-center rounded-full text-sm font-semibold tabular-nums",
                    date === today && "bg-primary text-primary-foreground",
                  )}
                >
                  {Number(date.slice(8))}
                </time>
              </div>
            ))}
          </div>
          {continuous.length > 0 && (
            <div className={cn(COLUMNS, "border-t border-border-subtle")}>
              <span className="sticky left-0 z-10 grid place-items-center bg-card text-xs text-muted-foreground">
                24 h/24
              </span>
              <div className="col-span-7 flex flex-col gap-1 border-l border-border-subtle p-1">
                {continuous.map((job) => (
                  <ContinuousBand key={job.name} job={job} today={today} onSelect={onSelect} />
                ))}
              </div>
            </div>
          )}
        </div>

        <div className={cn(COLUMNS, "relative")} style={{ height: 24 * HOUR }}>
          <div className="sticky left-0 z-10 bg-card" aria-hidden>
            {HOURS.slice(1).map((hour) => (
              <span
                key={hour}
                className="absolute right-2 -translate-y-1/2 text-xs text-muted-foreground tabular-nums"
                style={{ top: offset(hour * 60) }}
              >
                {hour} h
              </span>
            ))}
          </div>
          {days.map((date) => (
            <section
              key={date}
              aria-label={longDay(date)}
              data-today={date === today || undefined}
              className={cn(
                "relative border-l border-border-subtle",
                weekdayOf(date) > 5 && "bg-subtle",
              )}
              style={{
                backgroundImage: `repeating-linear-gradient(to bottom, transparent 0 ${HOUR - 1}px, var(--border-subtle) ${HOUR - 1}px ${HOUR}px)`,
              }}
            >
              {laneLayout(jobsOn(jobs, date), EVENT_MINUTES).map(({ job, start, lane, lanes }) => (
                <div
                  key={job.name}
                  className="absolute px-1"
                  style={{
                    // An event late in the evening stays inside the day.
                    top: Math.min(offset(start), 24 * HOUR - EVENT) + 1,
                    height: EVENT,
                    left: `${(lane / lanes) * 100}%`,
                    width: `${100 / lanes}%`,
                  }}
                >
                  <JobEvent job={job} day={date} now={now} onSelect={onSelect} />
                </div>
              ))}
              {date === today && (
                <div
                  aria-hidden
                  className="pointer-events-none absolute inset-x-0 z-[5] h-0.5 -translate-y-1/2 bg-danger"
                  style={{ top: offset(minutesOf(time)) }}
                >
                  <span className="absolute top-1/2 left-0 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-danger" />
                </div>
              )}
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
