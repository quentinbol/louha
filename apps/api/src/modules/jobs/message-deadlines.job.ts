import { parisTimestamp } from "../../common/paris-time";
import { AppDataSource } from "../../database/data-source";
import type { JobState } from "../../database/entities";
import { isAiConfigured } from "../ai/ai.client";
import { generateJson } from "../ai/ai.service";
import { createTaskOnce } from "../tasks/tasks.service";
import { notifyRun } from "./notify";
import type { Job } from "./scheduler";

/**
 * Reads the new live messages (inbound emails and Teams messages, not the imported history) and
 * turns dated requests and commitments ("ready by Friday", "send the quote Monday") into tasks
 * linked to the message and the client. Claude reads; the cursor makes sure each message is read
 * once. Without Claude the messages wait until it is configured.
 */

const BATCH = 25;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^\d{2}:\d{2}$/;

interface Message {
  id: string;
  /** created_at as Postgres prints it (microseconds kept): the cursor. */
  position: string;
  kind: "email" | "teams";
  createdAt: string;
  sentAt: string;
  author: string;
  clientId: string | null;
  clientName: string | null;
  text: string;
}

interface Extracted {
  tasks: {
    messageId: string;
    title: string;
    dueDate: string;
    dueTime: string;
    priority: "haute" | "normale" | "basse";
    reason: string;
  }[];
}

const SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["tasks"],
  properties: {
    tasks: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["messageId", "title", "dueDate", "dueTime", "priority", "reason"],
        properties: {
          messageId: { type: "string", description: "id of the message the task comes from" },
          title: {
            type: "string",
            description: "What to do, imperative, in French, at most 90 characters",
          },
          dueDate: { type: "string", description: "YYYY-MM-DD" },
          dueTime: {
            type: "string",
            description: "HH:MM if a time is stated, otherwise an empty string",
          },
          priority: { type: "string", enum: ["haute", "normale", "basse"] },
          reason: { type: "string", description: "The words of the message that set the deadline" },
        },
      },
    },
  },
};

const SYSTEM = `Tu lis les messages reçus par Brévane Froid & Cuisine (dépannage frigorifique et cuisine professionnelle) : emails de clients et messages Teams internes.
Repère uniquement les demandes ou engagements qui ont une échéance datée ou datable : « avant vendredi », « d'ici le 15 », « demain matin », « lundi prochain », « pour la fin de semaine ».
- Calcule la date à partir de la date d'envoi du message (sentAt, heure de Paris) : « vendredi » = le prochain vendredi après l'envoi.
- Ignore l'urgence sans date (« c'est urgent » seul), les politesses et les messages sans action.
- Un message peut donner plusieurs tâches. La plupart n'en donnent aucune : renvoie alors une liste vide.
- priorité haute si un client attend ou si une panne est en cours.`;

const weekday = (sentAt: string) =>
  new Intl.DateTimeFormat("fr-FR", { weekday: "long", timeZone: "UTC" }).format(
    new Date(`${sentAt.slice(0, 10)}T00:00:00Z`),
  );

const newMessages = async (cursor: string | null): Promise<Message[]> =>
  AppDataSource.query(
    `SELECT messages.*, "createdAt"::text AS position FROM (
       SELECT e.id, 'email' AS kind, e.created_at AS "createdAt", to_char(e.sent_at, 'YYYY-MM-DD"T"HH24:MI') AS "sentAt",
         e.from_address AS author, e.client_id AS "clientId", cl.name AS "clientName",
         left(coalesce(e.subject, '') || E'\\n' || coalesce(e.body, ''), 2000) AS text
       FROM emails e LEFT JOIN clients cl ON cl.id = e.client_id
       WHERE e.external_id IS NOT NULL AND e.direction = 'inbound'
       UNION ALL
       SELECT m.id, 'teams', m.created_at, to_char(m.sent_at, 'YYYY-MM-DD"T"HH24:MI'),
         coalesce(emp.first_name || ' ' || emp.last_name, m.author_name, '?') || ' (' || m.channel || ')', NULL, NULL,
         left(m.text, 2000)
       FROM teams_messages m LEFT JOIN employees emp ON emp.id = m.author_id
       WHERE m.external_id IS NOT NULL
     ) messages
     WHERE $1::timestamptz IS NULL OR "createdAt" > $1::timestamptz
     ORDER BY "createdAt" LIMIT $2`,
    [cursor, BATCH],
  );

interface Reading {
  read: number;
  created: number;
  /** Messages left for when Claude is configured. */
  waiting?: number;
  note?: string;
}

const summary = ({ read, created, waiting }: Reading, titles: string[]) => {
  if (waiting) return `**${waiting} message(s) en attente** : l'Assistant n'est pas configuré.`;
  if (!read)
    return "**Aucun nouveau message.** Tous les emails et messages Teams reçus sont déjà lus.";
  if (!created) return `**${read} message(s) lu(s)**, sans demande datée.`;
  return `**${read} message(s) lu(s), ${created} tâche(s) créée(s) :**\n\n${titles.map((t) => `- ${t}`).join("\n")}`;
};

/** Reads the next messages and adds the title of each task it creates to `titles`. */
const readMessages = async (state: JobState, titles: string[]): Promise<Reading> => {
  const messages = await newMessages(state.cursor);
  if (!messages.length) return { read: 0, created: 0 };
  if (!isAiConfigured)
    return {
      read: 0,
      created: 0,
      waiting: messages.length,
      note: "ANTHROPIC_API_KEY is not set",
    };

  const byId = new Map(messages.map((m) => [m.id, m]));
  const prompt = messages
    .map(
      (m) =>
        `<message id="${m.id}" type="${m.kind}" sentAt="${m.sentAt} (${weekday(m.sentAt)})" from="${m.author}"${m.clientName ? ` client="${m.clientName}"` : ""}>\n${m.text}\n</message>`,
    )
    .join("\n\n");
  const { tasks } = await generateJson<Extracted>({ system: SYSTEM, prompt, schema: SCHEMA });

  const counter = new Map<string, number>();
  for (const task of tasks) {
    const message = byId.get(task.messageId);
    if (!message || !DATE.test(task.dueDate) || !task.title.trim()) continue; // ignore anything not grounded
    const n = (counter.get(message.id) ?? 0) + 1;
    counter.set(message.id, n);
    const time = TIME.test(task.dueTime) ? task.dueTime : null;
    const id = await createTaskOnce({
      title: task.title.trim().slice(0, 200),
      description: `« ${task.reason.trim()} »\n— ${message.author}, ${message.sentAt.replace("T", " ")}`,
      kind: "echeance",
      priority: task.priority,
      dueAt: parisTimestamp(task.dueDate, time ?? "09:00"),
      allDay: !time,
      source: "message_deadlines",
      sourceKey: `deadline:${message.id}:${n}`,
      clientId: message.clientId,
      emailId: message.kind === "email" ? message.id : null,
      teamsMessageId: message.kind === "teams" ? message.id : null,
      data: { quote: task.reason, messageKind: message.kind },
    });
    if (id) titles.push(task.title.trim().replace(/\s+/g, " "));
  }

  // Read up to the last message of this batch: the next run continues from there.
  state.cursor = messages[messages.length - 1].position;
  return { read: messages.length, created: titles.length };
};

export const messageDeadlinesJob: Job = {
  name: "message_deadlines",
  label: "Échéances repérées dans les nouveaux emails et messages Teams",
  schedule: { every: 5 },
  run: async (state, requestedBy) => {
    const sentAt = new Date();
    const titles: string[] = [];
    const reading = await readMessages(state, titles);
    if (requestedBy) {
      await notifyRun(requestedBy, {
        title: "Lecture des messages",
        question: "Y a-t-il des demandes datées dans les nouveaux messages ?",
        sentAt,
        answer: summary(reading, titles),
      });
    }
    return { ...reading };
  },
};
