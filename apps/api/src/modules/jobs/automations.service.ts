import { badRequest, notFound } from "../../common/http-error";
import { env } from "../../config/env";
import { AppDataSource } from "../../database/data-source";
import { Activity, Automation, JobState } from "../../database/entities";
import { chat } from "../ai/ai.service";
import type { Owner } from "../ai/conversations.service";
import { notifyRun } from "./notify";
import { getJob, type Job, registerJob, unregisterJob } from "./scheduler";

/**
 * The automations written in the app. Each one is a job named after its id: at the chosen time
 * Claude answers the instructions with the read-only data tools, like a question in the chat. The
 * answer is kept as an activity (the calendar) and starts an unread conversation for its author, or
 * for whoever started the run by hand.
 * It cannot send or change anything.
 */

/** Each automation is a daily Claude call: bounds the cost. */
const MAX_AUTOMATIONS = 20;

export interface AutomationInput {
  title: string;
  instructions: string;
  dailyAt: string;
  days: number[];
}

const NOTES = `# Scheduled run

This question comes from an automation the user wrote earlier. They will read the answer later, as a
conversation they can continue: do not ask a question you need answered first, and do not mention the
automation. Keep it short and useful at a glance, in French. Contracts and the technician schedule
stop at ${env.REFERENCE_DATE}: use that date for them, and the real date for tasks and greetings.
You cannot change anything: if asked to send or modify something, prepare it for the user to check.`;

const toJob = (automation: Automation): Job => ({
  name: automation.id,
  label: automation.title,
  instructions: automation.instructions,
  schedule: { dailyAt: automation.dailyAt, days: automation.days },
  run: async (_state, requestedBy) => {
    const { title, instructions, userId, visitorId } = automation;
    const owner = requestedBy ?? (userId ? { userId, visitorId } : null);
    const sentAt = new Date();
    const result = await chat([{ role: "user", content: instructions }], NOTES);
    const text = result.text.trim();
    if (!text) throw new Error("The assistant returned an empty answer");
    // Deleted while Claude was writing: nothing left to attach the text to.
    if (getJob(automation.id)) {
      await AppDataSource.transaction(async (manager) => {
        await manager.insert(Activity, {
          kind: "automation",
          text,
          data: { job: automation.id, title, toolCalls: result.toolCalls.length },
        });
        if (!owner) return;
        await notifyRun(
          owner,
          {
            automationId: automation.id,
            title,
            question: instructions,
            sentAt,
            answer: text,
            toolCalls: result.toolCalls,
          },
          manager,
        );
      });
    }
    return { characters: text.length, tools: result.toolCalls.length };
  },
});

const automations = () => AppDataSource.getRepository(Automation);

export const registerAutomations = async () => {
  for (const automation of await automations().find()) registerJob(toJob(automation));
};

const clean = (input: AutomationInput) => ({
  title: input.title.trim(),
  instructions: input.instructions.trim(),
  dailyAt: input.dailyAt,
  days: [...new Set(input.days)].sort((a, b) => a - b),
});

export const createAutomation = async (input: AutomationInput, owner: Owner) => {
  if ((await automations().count()) >= MAX_AUTOMATIONS) {
    throw badRequest(`At most ${MAX_AUTOMATIONS} automations`);
  }
  const automation = await AppDataSource.transaction(async (manager) => {
    const saved = await manager.save(manager.create(Automation, { ...clean(input), ...owner }));
    await manager.insert(JobState, { name: saved.id, activeSince: new Date() });
    return saved;
  });
  registerJob(toJob(automation));
  return { name: automation.id };
};

const findAutomation = async (id: string) => {
  const job = getJob(id);
  if (!job) throw notFound(`Unknown job ${id}`);
  if (!job.instructions) throw badRequest(`${id} is a built-in job: it can only be turned off`);
  return automations().findOneByOrFail({ id });
};

export const updateAutomation = async (id: string, input: AutomationInput) => {
  const automation = await findAutomation(id);
  const next = clean(input);
  const moved = next.dailyAt !== automation.dailyAt || next.days.join() !== automation.days.join();
  await AppDataSource.transaction(async (manager) => {
    await manager.save(manager.merge(Automation, automation, { ...next, days: next.days }));
    if (moved) await manager.update(JobState, { name: id }, { activeSince: new Date() });
  });
  registerJob(toJob(automation));
  return { name: id };
};

/** Deletes the automation and its texts in the calendar. Its conversations belong to the user. */
export const deleteAutomation = async (id: string) => {
  await findAutomation(id);
  await AppDataSource.transaction(async (manager) => {
    await manager.delete(Automation, { id });
    await manager.delete(JobState, { name: id });
    await manager.query(`DELETE FROM activities WHERE kind = 'automation' AND data->>'job' = $1`, [
      id,
    ]);
  });
  unregisterJob(id);
};
