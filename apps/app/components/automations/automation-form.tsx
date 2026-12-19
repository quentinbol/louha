"use client";

import { type FormEvent, useId, useState } from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { type AutomationInput, type Job, useSaveAutomationMutation } from "@/lib/api/jobs";
import { DailyFields, EVERY_DAY, FormFooter } from "./form-fields";
import { isDaily } from "./schedule";

const WEEKDAYS = [1, 2, 3, 4, 5];

const EMPTY: AutomationInput = { title: "", instructions: "", dailyAt: "08:00", days: WEEKDAYS };

const inputOf = (job: Job): AutomationInput => ({
  title: job.label,
  instructions: job.instructions ?? "",
  dailyAt: isDaily(job) ? job.schedule.dailyAt : EMPTY.dailyAt,
  days: (isDaily(job) && job.schedule.days) || EVERY_DAY,
});

/** Adds an automation, or changes `job`, one the client wrote. */
export function AutomationForm({ job, onClose }: { job?: Job; onClose: () => void }) {
  const id = useId();
  const [values, setValues] = useState(() => (job ? inputOf(job) : EMPTY));
  const [save, { isLoading, error }] = useSaveAutomationMutation();
  const change = (part: Partial<AutomationInput>) => setValues({ ...values, ...part });

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const result = await save({ name: job?.name, input: values });
    if (!result.error) onClose();
  };

  return (
    <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
      <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto p-5">
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${id}-title`} className="text-sm font-medium">
            Nom
          </label>
          <Input
            id={`${id}-title`}
            value={values.title}
            onChange={(event) => change({ title: event.target.value })}
            maxLength={60}
            required
            pattern=".*\S.*"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${id}-instructions`} className="text-sm font-medium">
            Que doit préparer l'Assistant ?
          </label>
          <Textarea
            id={`${id}-instructions`}
            aria-describedby={`${id}-help`}
            value={values.instructions}
            onChange={(event) => change({ instructions: event.target.value })}
            maxLength={2000}
            required
            placeholder="Donne-moi un résumé de la journée et mes 3 objectifs prioritaires."
            className="min-h-32 bg-card"
          />
          <p id={`${id}-help`} className="text-xs text-muted-foreground">
            Écrivez-le comme une question à l'Assistant. À chaque passage, sa réponse ouvre une
            conversation et une notification vous prévient. Il n'envoie et ne modifie rien.
          </p>
        </div>
        <DailyFields value={values} onChange={change} />
      </div>
      <FormFooter
        label={job ? "Enregistrer" : "Ajouter l'automatisation"}
        disabled={isLoading || !values.days.length || !values.instructions.trim()}
        error={
          error &&
          ("status" in error && error.status === 400
            ? "Vous avez atteint la limite de 20 automatisations. Supprimez-en une pour en ajouter."
            : "L'automatisation n'a pas été enregistrée. Réessayez.")
        }
        onClose={onClose}
      />
    </form>
  );
}
