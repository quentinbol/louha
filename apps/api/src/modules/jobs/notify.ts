import type { EntityManager } from "typeorm";
import { AppDataSource } from "../../database/data-source";
import { type Owner, startAutomatedConversation } from "../ai/conversations.service";

const shortDay = new Intl.DateTimeFormat("fr-FR", {
  day: "numeric",
  month: "short",
  timeZone: "Europe/Paris",
});

interface Run {
  title: string;
  /** Shown as the user's message. */
  question: string;
  sentAt: Date;
  answer: string;
  toolCalls?: { name: string; input: unknown }[];
  automationId?: string;
}

/** Tells someone what a run produced: an unread conversation they can continue. */
export const notifyRun = (
  owner: Owner,
  { title, toolCalls = [], automationId, ...run }: Run,
  manager: EntityManager = AppDataSource.manager,
) =>
  startAutomatedConversation(manager, owner, {
    ...run,
    title: `${title} · ${shortDay.format(run.sentAt)}`,
    automationId: automationId ?? null,
    answeredAt: new Date(),
    toolCalls,
  });

/** Text from the data, safe in a Markdown table cell. */
export const cell = (text: string) => text.replace(/\s+/g, " ").replaceAll("|", "\\|");
