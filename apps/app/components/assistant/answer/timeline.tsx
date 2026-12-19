import { ToneDot } from "@/components/common/tone-dot";
import { formatDate } from "@/lib/format";
import type { TimelineEvent } from "./blocks";

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

const dateLabel = (date: string) =>
  ISO_DAY.test(date) && !Number.isNaN(Date.parse(date)) ? formatDate(date) : date;

/** What happened, in order: visits, emails, invoices, deadlines. */
export function Timeline({ events }: { events: TimelineEvent[] }) {
  return (
    <ol className="rounded-xl border bg-card px-4 py-3.5 shadow-sm">
      {events.map((event, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: events never move.
        <li key={i} className="group relative flex gap-3 pb-4 last:pb-0">
          <i
            aria-hidden
            className="absolute top-4 -bottom-1 left-[3.5px] w-px bg-border group-last:hidden"
          />
          <ToneDot tone={event.tone} className="mt-1.5" />
          <div className="min-w-0 flex-1 text-[13px] leading-normal">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3">
              <b className="font-medium text-foreground">{event.title}</b>
              <span className="text-xs text-muted-foreground tabular-nums">
                {dateLabel(event.date)}
              </span>
            </div>
            {event.detail && <p className="text-muted-foreground">{event.detail}</p>}
          </div>
        </li>
      ))}
    </ol>
  );
}
