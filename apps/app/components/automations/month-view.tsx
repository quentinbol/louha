import { cn } from "cn";
import { longDay, shortWeekday } from "./format-day";
import { ContinuousBand, JobEvent } from "./job-event";
import { isContinuous, jobsOn, monthWeeks, weekdayOf } from "./schedule";
import type { CalendarViewProps } from "./week-view";

interface MonthViewProps extends CalendarViewProps {
  onOpenWeek: (day: string) => void;
}

export function MonthView({ jobs, day, now, today, onSelect, onOpenWeek }: MonthViewProps) {
  const weeks = monthWeeks(day);
  const month = day.slice(0, 7);
  const continuous = jobs.filter(isContinuous);

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto bg-card">
      {continuous.length > 0 && (
        <div className="flex flex-col gap-1 border-b border-border-subtle p-1">
          {continuous.map((job) => (
            <ContinuousBand key={job.name} job={job} today={today} onSelect={onSelect} />
          ))}
        </div>
      )}
      <div className="sticky top-0 z-10 grid shrink-0 grid-cols-7 border-b bg-card">
        {weeks[0].map((date) => (
          <span key={date} className="py-2 text-center text-xs text-muted-foreground">
            {shortWeekday(date)}
          </span>
        ))}
      </div>
      <div className="grid flex-1 auto-rows-[minmax(7rem,1fr)] grid-cols-7">
        {weeks.flat().map((date) => {
          const outside = !date.startsWith(month);
          return (
            <section
              key={date}
              aria-label={longDay(date)}
              className={cn(
                "flex min-w-0 flex-col gap-1 border-r border-b border-border-subtle p-1 nth-[7n]:border-r-0",
                (outside || weekdayOf(date) > 5) && "bg-subtle",
              )}
            >
              <button
                type="button"
                aria-label={`Voir la semaine du ${longDay(date)}`}
                aria-current={date === today ? "date" : undefined}
                onClick={() => onOpenWeek(date)}
                className={cn(
                  "grid size-7 cursor-pointer place-items-center self-end rounded-full text-xs font-medium tabular-nums transition-colors hover:bg-muted",
                  outside && "text-muted-foreground",
                  date === today && "bg-primary text-primary-foreground hover:bg-primary-hover",
                )}
              >
                {Number(date.slice(8))}
              </button>
              <div className={cn("flex flex-col gap-1", outside && "opacity-60")}>
                {jobsOn(jobs, date).map((job) => (
                  <JobEvent
                    key={job.name}
                    compact
                    job={job}
                    day={date}
                    now={now}
                    onSelect={onSelect}
                  />
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
