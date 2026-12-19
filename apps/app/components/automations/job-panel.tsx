import { LoaderCircle, Pencil, Play } from "lucide-react";
import type { ReactNode } from "react";
import { useNotifications } from "@/components/notifications/notifications-provider";
import { Button } from "@/components/ui/button";
import { SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { type Job, useRunJobMutation } from "@/lib/api/jobs";
import { capitalize, longDay, relativeDay } from "./format-day";
import { StatusIcon } from "./job-event";
import { jobInfo, resultLines, STATUS, scheduleLabel, spokenTime } from "./job-info";
import { JobOutput } from "./job-output";
import { isDaily, nextRunDay, parisClock, type RunStatus, statusOn } from "./schedule";

const EXPLANATION: Record<RunStatus, string> = {
  planned: "Ce passage se lancera tout seul, sans action de votre part.",
  paused: "Les automatisations sont en pause : ce passage n'aura pas lieu.",
  running: "Ce passage est en train de s'exécuter.",
  success: "Ce passage s'est bien terminé.",
  error: "Ce passage a échoué.",
  missed: "Aucun passage n'a eu lieu ce jour-là.",
  past: "Louha ne garde que le détail du dernier passage : on ne sait pas comment celui-ci s'est terminé.",
};

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-1">
      <h3 className="text-xs text-muted-foreground">{title}</h3>
      <div className="text-sm">{children}</div>
    </section>
  );
}

const nextRunLabel = (job: Job, now: Date, today: string) => {
  if (!job.schedulerOn) return "Aucun, les automatisations sont en pause";
  if (!isDaily(job)) return "Dans les prochaines minutes";
  const next = nextRunDay(job, now);
  return next
    ? `${capitalize(relativeDay(next, today))} à ${spokenTime(job.schedule.dailyAt)}`
    : "Aucun passage prévu";
};

/** Starts the job now. The panel closes: what follows shows as a notification, on any page. */
function RunButton({ job, title, onStarted }: { job: Job; title: string; onStarted: () => void }) {
  const [run, { isLoading, isError }] = useRunJobMutation();
  const { watchRun } = useNotifications();
  const busy = isLoading || job.running;

  const start = async () => {
    const { error } = await run(job.name);
    if (error) return;
    watchRun({ name: job.name, title, since: job.lastRunAt });
    onStarted();
  };

  return (
    <>
      <Button disabled={busy} onClick={start}>
        {busy ? <LoaderCircle className="motion-safe:animate-spin" /> : <Play />}
        {busy ? "En cours…" : "Lancer maintenant"}
      </Button>
      {isError && (
        <p role="alert" className="order-last w-full text-sm text-danger">
          Le lancement a échoué. Réessayez.
        </p>
      )}
    </>
  );
}

export function JobPanel({
  job,
  day,
  now,
  onEdit,
  onStarted,
}: {
  job: Job;
  day: string | null;
  now: Date;
  onEdit: () => void;
  onStarted: () => void;
}) {
  const { title, description, icon: Icon } = jobInfo(job);
  const today = parisClock(now).date;
  const status = day ? statusOn(job, day, now) : null;
  const last = job.lastRunAt ? parisClock(new Date(job.lastRunAt)) : null;
  const failed = job.lastStatus === "error";
  const lines = failed ? [] : resultLines(job);

  return (
    <>
      <SheetHeader className="gap-3 border-b bg-card p-5 pr-12">
        <SheetTitle className="flex items-center gap-2 text-lg">
          <Icon aria-hidden className="size-5 shrink-0" />
          {title}
        </SheetTitle>
        <SheetDescription className="leading-relaxed whitespace-pre-line">
          {description}
        </SheetDescription>
      </SheetHeader>
      <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-5 pb-6">
        {day && status && (
          <Section title={capitalize(longDay(day))}>
            <p className="flex items-center gap-1.5 font-medium">
              <StatusIcon status={status} className="size-4" />
              {STATUS[status].label}
            </p>
            <p className="mt-1 text-muted-foreground">{EXPLANATION[status]}</p>
          </Section>
        )}
        <JobOutput job={job} day={day} />
        <Section title="Fréquence">{scheduleLabel(job.schedule)} (heure de Paris)</Section>
        <Section title="Prochain passage">{nextRunLabel(job, now, today)}</Section>
        <Section title="Dernier passage">
          {last ? (
            <>
              <p className="flex items-center gap-1.5">
                <StatusIcon status={failed ? "error" : "success"} className="size-4" />
                {capitalize(relativeDay(last.date, today))} à {spokenTime(last.time)}
              </p>
              {lines.length > 0 && (
                <ul className="mt-2 list-disc space-y-1 pl-5 text-muted-foreground">
                  {lines.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              )}
              {failed && job.lastError && (
                <p className="mt-2 rounded-md bg-danger-soft p-3 text-xs break-words text-danger">
                  {job.lastError}
                </p>
              )}
            </>
          ) : (
            "Aucun pour l'instant"
          )}
        </Section>
      </div>
      <div className="flex flex-wrap items-center gap-2 border-t bg-card p-4">
        <RunButton job={job} title={title} onStarted={onStarted} />
        <Button variant="outline" onClick={onEdit}>
          <Pencil />
          Modifier
        </Button>
      </div>
    </>
  );
}
