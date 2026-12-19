"use client";

import { cn } from "cn";
import Link from "next/link";
import { AnswerText } from "@/components/assistant/answer/answer-text";
import { conversationHref } from "@/components/assistant/new-chat";
import { Skeleton } from "@/components/ui/skeleton";
import { useListConversationsQuery } from "@/lib/api/assistant";
import { type Job, useGetJobReportQuery, useListJobTasksQuery } from "@/lib/api/jobs";
import { formatDate } from "@/lib/format";
import { splitFollowUps } from "../assistant/answer/blocks";
import { longDay } from "./format-day";
import { parisClock } from "./schedule";

/** Built-in jobs whose result is tasks rather than a text. */
const TASK_JOBS = ["renewal_drafts", "message_deadlines"];

const FAILED = <p className="text-sm text-muted-foreground">Le résultat ne s'est pas chargé.</p>;

function Report({ job, day }: { job: Job; day: string }) {
  const { data, isError } = useGetJobReportQuery({ name: job.name, day, run: job.lastRunAt });
  if (isError) return FAILED;
  if (!data) return <Skeleton className="h-40 w-full" />;
  return (
    <div className="rounded-lg border bg-card p-4">
      <AnswerText text={splitFollowUps(data.text).text} />
    </div>
  );
}

/** Where the same text can be continued, if this visitor wrote the automation. */
function ConversationLink({ job, day }: { job: Job; day: string }) {
  const { data } = useListConversationsQuery();
  const conversation = data?.find(
    (item) => item.automationId === job.name && parisClock(new Date(item.createdAt)).date === day,
  );
  if (!conversation) return null;
  return (
    <Link
      href={conversationHref(conversation.id)}
      className="text-sm font-medium text-primary underline-offset-4 hover:underline"
    >
      Ouvrir la conversation
    </Link>
  );
}

function Tasks({ job }: { job: Job }) {
  const { data, isError } = useListJobTasksQuery({ source: job.name, run: job.lastRunAt });
  if (isError) return FAILED;
  if (!data) return <Skeleton className="h-40 w-full" />;
  if (!data.data.length) {
    return <p className="text-sm text-muted-foreground">Aucune tâche créée pour l'instant.</p>;
  }
  return (
    <>
      <ul className="divide-y rounded-lg border bg-card">
        {data.data.map((task) => (
          <li key={task.id} className="px-4 py-3 text-sm">
            <p className={cn(task.status !== "a_faire" && "text-muted-foreground line-through")}>
              {task.title}
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              À faire pour le {formatDate(task.dueAt.slice(0, 10))}
            </p>
          </li>
        ))}
      </ul>
      {data.meta.total > data.data.length && (
        <p className="text-xs text-muted-foreground">
          Les {data.data.length} plus récentes sur {data.meta.total}.
        </p>
      )}
    </>
  );
}

/** What the job produced: the text of the chosen day (or the latest one), or its tasks. */
export function JobOutput({ job, day }: { job: Job; day: string | null }) {
  if (TASK_JOBS.includes(job.name)) {
    return (
      <section className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="text-sm font-medium">Dernières tâches créées</h3>
          {job.name === "renewal_drafts" && (
            <Link
              href="/echeances"
              className="text-sm font-medium text-primary underline-offset-4 hover:underline"
            >
              Ouvrir les échéances
            </Link>
          )}
        </div>
        <Tasks job={job} />
      </section>
    );
  }
  const latest = [...job.reportDays].sort().at(-1);
  const shown = day && job.reportDays.includes(day) ? day : latest;
  return (
    <section className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-sm font-medium">
          {shown && shown !== day ? `Dernier résultat, ${longDay(shown)}` : "Résultat"}
        </h3>
        {shown && <ConversationLink job={job} day={shown} />}
      </div>
      {shown ? (
        <Report job={job} day={shown} />
      ) : (
        <p className="text-sm text-muted-foreground">
          Le texte rédigé s'affichera ici après le premier passage réussi.
        </p>
      )}
    </section>
  );
}
