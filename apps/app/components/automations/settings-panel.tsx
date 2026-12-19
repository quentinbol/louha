"use client";

import { ArrowLeft, Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import { type Job, useDeleteAutomationMutation, useSetJobEnabledMutation } from "@/lib/api/jobs";
import { AutomationForm } from "./automation-form";
import { jobInfo, scheduleLabel } from "./job-info";
import { ScheduleForm } from "./schedule-form";

function DeleteConfirm({ job, onClose }: { job: Job; onClose: () => void }) {
  const [remove, { isLoading, isError }] = useDeleteAutomationMutation();
  return (
    <div className="mt-3 rounded-md bg-danger-soft p-3 text-sm">
      <p role={isError ? "alert" : undefined} className="text-danger">
        {isError
          ? "La suppression a échoué. Réessayez."
          : "Supprimer cette automatisation ? Ses conversations restent dans l'Assistant."}
      </p>
      <div className="mt-2 flex gap-1.5">
        <Button
          variant="destructive"
          size="sm"
          disabled={isLoading}
          onClick={() => remove(job.name)}
        >
          Supprimer
        </Button>
        <Button variant="ghost" size="sm" autoFocus onClick={onClose}>
          Annuler
        </Button>
      </div>
    </div>
  );
}

function JobRow({ job, onEdit }: { job: Job; onEdit: () => void }) {
  const { title, icon: Icon } = jobInfo(job);
  const [setEnabled, { isLoading, isError }] = useSetJobEnabledMutation();
  const [deleting, setDeleting] = useState(false);

  return (
    <li className="p-4">
      <div className="flex items-center gap-3">
        <Icon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium" title={title}>
            {title}
          </p>
          <p className="text-xs text-muted-foreground">{scheduleLabel(job.schedule)}</p>
        </div>
        <div className="flex text-muted-foreground">
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`Modifier « ${title} »`}
            onClick={onEdit}
          >
            <Pencil />
          </Button>
          {job.instructions !== null && (
            <Button
              variant="ghost"
              size="icon-sm"
              className="hover:text-danger"
              aria-label={`Supprimer « ${title} »`}
              onClick={() => setDeleting(true)}
            >
              <Trash2 />
            </Button>
          )}
        </div>
        <Switch
          checked={job.enabled}
          disabled={isLoading}
          aria-label={`Activer « ${title} »`}
          onCheckedChange={(enabled) => setEnabled({ name: job.name, enabled })}
        />
      </div>
      {isError && (
        <p role="alert" className="mt-2 text-xs text-danger">
          Le changement n'a pas été enregistré. Réessayez.
        </p>
      )}
      {deleting && <DeleteConfirm job={job} onClose={() => setDeleting(false)} />}
    </li>
  );
}

function JobGroup({
  title,
  jobs,
  onEdit,
}: {
  title: string;
  jobs: Job[];
  onEdit: (name: string) => void;
}) {
  return (
    <section>
      <h3 className="mb-2 text-sm font-medium">{title}</h3>
      <ul className="divide-y rounded-lg border bg-card">
        {jobs.map((job) => (
          <JobRow key={job.name} job={job} onEdit={() => onEdit(job.name)} />
        ))}
      </ul>
    </section>
  );
}

/** Turn jobs on and off, change them, and add or delete the client's own automations. */
export function SettingsPanel({ jobs, editing }: { jobs: Job[]; editing: string | null }) {
  /** "new", the name of the job being changed, or null for the list. */
  const [form, setForm] = useState(editing);
  const own = jobs.filter((job) => job.instructions !== null);
  const edited = jobs.find((job) => job.name === form);

  if (form === "new" || edited) {
    return (
      <>
        <SheetHeader className="border-b bg-card p-5 pr-12">
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon-sm"
              className="-ml-1.5"
              aria-label="Retour à la liste"
              onClick={() => setForm(null)}
            >
              <ArrowLeft />
            </Button>
            <SheetTitle className="text-lg">
              {edited ? "Modifier l'automatisation" : "Nouvelle automatisation"}
            </SheetTitle>
          </div>
          <SheetDescription className="sr-only">
            {edited ? "Réglages de l'automatisation" : "Nom, consigne, jours et heure"}
          </SheetDescription>
        </SheetHeader>
        {edited && edited.instructions === null ? (
          <ScheduleForm job={edited} onClose={() => setForm(null)} />
        ) : (
          <AutomationForm job={edited} onClose={() => setForm(null)} />
        )}
      </>
    );
  }

  return (
    <>
      <SheetHeader className="border-b bg-card p-5 pr-12">
        <SheetTitle className="text-lg">Configurer les automatisations</SheetTitle>
        <SheetDescription>
          Ce qui est désactivé disparaît du calendrier et ne se lance plus.
        </SheetDescription>
      </SheetHeader>
      <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto p-5">
        <Button className="w-full" onClick={() => setForm("new")}>
          <Plus />
          Ajouter une automatisation
        </Button>
        {own.length > 0 && <JobGroup title="Vos automatisations" jobs={own} onEdit={setForm} />}
        <JobGroup
          title="Incluses dans Louha"
          jobs={jobs.filter((job) => job.instructions === null)}
          onEdit={setForm}
        />
      </div>
    </>
  );
}
