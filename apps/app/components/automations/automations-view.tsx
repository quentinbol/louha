"use client";

import { ChevronLeft, ChevronRight, CirclePause, Settings2 } from "lucide-react";
import { useState } from "react";
import { EmptyState, ErrorState } from "@/components/common/feedback";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { type Job, useListJobsQuery } from "@/lib/api/jobs";
import { monthTitle, relativeDay, weekTitle } from "./format-day";
import type { Selection } from "./job-event";
import { jobInfo, spokenTime } from "./job-info";
import { JobPanel } from "./job-panel";
import { MonthView } from "./month-view";
import { addDays, isDaily, nextRunDay, shiftMonth } from "./schedule";
import { SettingsPanel } from "./settings-panel";
import { type CalendarMode, useCalendar, useNow } from "./use-calendar";
import { WeekView } from "./week-view";

const nextRunText = (jobs: Job[], now: Date, today: string) => {
  const [next] = jobs
    .filter(isDaily)
    .flatMap((job) => {
      const day = nextRunDay(job, now);
      return day ? [{ job, day, at: `${day} ${job.schedule.dailyAt}` }] : [];
    })
    .sort((a, b) => a.at.localeCompare(b.at));
  if (!next) return null;
  const when = `${relativeDay(next.day, today)} à ${spokenTime(next.job.schedule.dailyAt)}`;
  return `Prochain passage : ${jobInfo(next.job).title}, ${when}`;
};

export function AutomationsView() {
  const {
    data: allJobs,
    isError,
    refetch,
  } = useListJobsQuery(undefined, { pollingInterval: 60_000 });
  const [{ mode, day: chosenDay }, update] = useCalendar();
  const { now, date: today, time } = useNow();
  const [selection, setSelection] = useState<Selection | null>(null);
  const [open, setOpen] = useState(false);
  const [configuring, setConfiguring] = useState(false);
  /** Job the settings open on; null opens the list. */
  const [editing, setEditing] = useState<string | null>(null);
  const jobs = allJobs?.filter((job) => job.enabled);

  const day = chosenDay ?? today;
  const monthly = mode === "mois";
  const move = (step: number) =>
    update({ day: monthly ? shiftMonth(day, step) : addDays(day, step * 7) });
  const select = (next: Selection) => {
    setSelection(next);
    setOpen(true);
  };
  const configure = (name: string | null) => {
    setOpen(false);
    setEditing(name);
    setConfiguring(true);
  };
  const selectedJob = jobs?.find((job) => job.name === selection?.name);
  const paused = !!jobs?.length && jobs.every((job) => !job.schedulerOn);

  return (
    <div className="flex h-svh min-w-0 flex-col">
      <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b bg-card px-4 py-3 md:px-6">
        <div className="flex min-w-0 items-center gap-2">
          <SidebarTrigger className="-ml-1.5 text-muted-foreground md:hidden" />
          <div className="min-w-0">
            <h1 className="text-xl leading-tight font-semibold tracking-[-0.02em]">
              Automatisations
            </h1>
            {!paused && (
              <p className="min-h-5 text-sm text-muted-foreground">
                {jobs && nextRunText(jobs, now, today)}
              </p>
            )}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <h2 aria-live="polite" className="text-sm font-medium tabular-nums">
            {monthly ? monthTitle(day) : weekTitle(day)}
          </h2>
          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="icon-sm"
              aria-label={monthly ? "Mois précédent" : "Semaine précédente"}
              onClick={() => move(-1)}
            >
              <ChevronLeft />
            </Button>
            <Button variant="outline" size="sm" onClick={() => update({ day: null })}>
              Aujourd'hui
            </Button>
            <Button
              variant="outline"
              size="icon-sm"
              aria-label={monthly ? "Mois suivant" : "Semaine suivante"}
              onClick={() => move(1)}
            >
              <ChevronRight />
            </Button>
          </div>
          <Tabs value={mode} onValueChange={(value) => update({ mode: value as CalendarMode })}>
            <TabsList aria-label="Affichage du calendrier">
              <TabsTrigger value="semaine">Semaine</TabsTrigger>
              <TabsTrigger value="mois">Mois</TabsTrigger>
            </TabsList>
          </Tabs>
          <Button size="sm" disabled={!allJobs} onClick={() => configure(null)}>
            <Settings2 />
            Configurer
          </Button>
        </div>
      </header>

      {paused && (
        <p className="flex items-center gap-2 border-b bg-warning-soft px-4 py-2 text-sm text-warning md:px-6">
          <CirclePause aria-hidden className="size-4 shrink-0" />
          Les automatisations sont en pause sur ce serveur : aucun passage n'est programmé.
        </p>
      )}

      {jobs?.length ? (
        monthly ? (
          <MonthView
            jobs={jobs}
            day={day}
            now={now}
            today={today}
            onSelect={select}
            onOpenWeek={(date) => update({ mode: "semaine", day: date })}
          />
        ) : (
          <WeekView jobs={jobs} day={day} now={now} today={today} time={time} onSelect={select} />
        )
      ) : (
        <div className="min-h-0 flex-1 p-4 md:p-6">
          {jobs ? (
            <EmptyState
              title="Aucune automatisation active."
              description="Utilisez le bouton Configurer pour en activer ou en ajouter une."
            />
          ) : isError ? (
            <ErrorState onRetry={refetch} />
          ) : (
            <Skeleton className="size-full" />
          )}
        </div>
      )}

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent className="w-full gap-5 sm:max-w-lg">
          {selectedJob && selection && (
            <JobPanel
              job={selectedJob}
              day={selection.day}
              now={now}
              onEdit={() => configure(selectedJob.name)}
              onStarted={() => setOpen(false)}
            />
          )}
        </SheetContent>
      </Sheet>
      <Sheet open={configuring} onOpenChange={setConfiguring}>
        <SheetContent className="w-full gap-0 sm:max-w-md">
          {allJobs && <SettingsPanel jobs={allJobs} editing={editing} />}
        </SheetContent>
      </Sheet>
    </div>
  );
}
