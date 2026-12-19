"use client";

import { type FormEvent, useId, useState } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { type Job, useSetJobScheduleMutation } from "@/lib/api/jobs";
import { DailyFields, EVERY_DAY, FormFooter } from "./form-fields";
import { jobInfo, scheduleLabel } from "./job-info";

const INTERVALS = [5, 10, 15, 30, 60, 120, 240];

/** Changes when a built-in job runs. What it does is fixed. */
export function ScheduleForm({ job, onClose }: { job: Job; onClose: () => void }) {
  const id = useId();
  const [schedule, setSchedule] = useState(() =>
    "every" in job.schedule ? job.schedule : { days: EVERY_DAY, ...job.schedule },
  );
  const [save, { isLoading, isError }] = useSetJobScheduleMutation();

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const { error } = await save({ name: job.name, schedule });
    if (!error) onClose();
  };

  return (
    <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
      <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto p-5">
        <div className="flex flex-col gap-1.5">
          <p className="text-sm font-medium">{jobInfo(job).title}</p>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {jobInfo(job).description}
          </p>
        </div>
        {"every" in schedule ? (
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${id}-every`} className="text-sm font-medium">
              Fréquence
            </label>
            <Select
              value={String(schedule.every)}
              onValueChange={(every) => setSchedule({ every: Number(every) })}
            >
              <SelectTrigger id={`${id}-every`} className="w-56 bg-card">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {[...new Set([...INTERVALS, schedule.every])]
                  .sort((a, b) => a - b)
                  .map((every) => (
                    <SelectItem key={every} value={String(every)}>
                      {scheduleLabel({ every })}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
          </div>
        ) : (
          <DailyFields
            value={schedule}
            onChange={(part) => setSchedule({ ...schedule, ...part })}
          />
        )}
      </div>
      <FormFooter
        label="Enregistrer"
        disabled={isLoading || ("days" in schedule && !schedule.days.length)}
        error={isError ? "L'horaire n'a pas été enregistré. Réessayez." : undefined}
        onClose={onClose}
      />
    </form>
  );
}
