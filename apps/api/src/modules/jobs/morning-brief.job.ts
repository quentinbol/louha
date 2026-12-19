import { parisNow } from "../../common/paris-time";
import { env } from "../../config/env";
import { AppDataSource } from "../../database/data-source";
import type { JobState } from "../../database/entities";
import { isAiConfigured } from "../ai/ai.client";
import { runWithTools } from "../ai/ai.service";
import { getInbox, getUpcomingRenewals } from "../brain/brain.service";
import { resend } from "../inbound/inbound.service";
import { LOUHA_INSTRUCTIONS } from "../mcp/tools";
import { listTasks } from "../tasks/tasks.service";
import { notifyRun } from "./notify";
import { EVERY_DAY, nextDay, WEEKDAYS } from "./schedule";
import type { Job } from "./scheduler";

/**
 * Weekday mornings: the day's priorities for the team. Claude reads the data through the same tools
 * as the chat and the MCP (tasks, renewals at risk, inbox, schedule) and writes a short brief;
 * without Claude, a plain list is built from the same queries. Stored as an activity (the app can
 * show it) and emailed to BRIEF_RECIPIENTS.
 */

const frenchDate = (date: string) =>
  new Intl.DateTimeFormat("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`));

const system = (today: string) => `${LOUHA_INSTRUCTIONS}

Tu écris le brief du matin de l'équipe de Brévane Froid & Cuisine, en français.
Nous sommes le ${frenchDate(today)} (${today}). Les données métier (contrats, planning) sont arrêtées au ${env.REFERENCE_DATE} : utilise cette date pour le planning des techniciens.
Utilise les outils pour lire : les tâches à faire (list_tasks à partir d'aujourd'hui, en retard comprises), les contrats à risque (list_upcoming_renewals, risque critique et eleve), les emails sans réponse (list_inbox), et le planning du jour de données (get_schedule).
Format : texte brut lisible dans un email, sans Markdown lourd. 4 sections courtes : « À faire aujourd'hui », « Contrats à sauver », « Clients qui attendent une réponse », « Sur le terrain ». 3 à 5 lignes par section au maximum, les plus importantes d'abord, avec les références (CT-…, client). Chaque chiffre vient des outils. Pas de formule d'introduction ni de conclusion.`;

const SHOWN = 8;

const plainBrief = async (today: string) => {
  const tasks = await listTasks({
    from: today,
    to: today,
    status: "a_faire",
    withOverdue: true,
    limit: 100,
  });
  const renewals = await getUpcomingRenewals(env.REFERENCE_DATE, 60, "expresse");
  const atRisk = renewals.data
    .map(
      (c) =>
        c as unknown as {
          reference: string;
          client: { name: string };
          daysLeft: number;
          risk: string;
          proposalSent: boolean;
        },
    )
    .filter(
      (c) => c.daysLeft >= 0 && !c.proposalSent && (c.risk === "critique" || c.risk === "eleve"),
    );
  const inbox = await getInbox(undefined, 1, 1);
  const line = (text: string) => `- ${text}`;
  const more = (total: number) => (total > SHOWN ? [line(`… et ${total - SHOWN} autre(s)`)] : []);
  return [
    "À faire aujourd'hui",
    ...(tasks.length
      ? tasks
          .slice(0, SHOWN)
          .map((t) => line(`${t.dueDate < today ? "[en retard] " : ""}${t.title}`))
      : [line("Aucune tâche.")]),
    ...more(tasks.length),
    "",
    "Contrats à sauver",
    ...(atRisk.length
      ? atRisk
          .slice(0, SHOWN)
          .map((c) =>
            line(
              `${c.reference} — ${c.client.name} : échéance dans ${c.daysLeft} j, proposition non envoyée`,
            ),
          )
      : [line("Aucun contrat à risque élevé.")]),
    ...more(atRisk.length),
    "",
    "Clients qui attendent une réponse",
    line(`${inbox.meta.total} email(s) client sans réponse.`),
  ].join("\n");
};

/** The days chosen in the app, or the job's own. */
const daysOf = ({ schedule }: JobState) =>
  schedule && "dailyAt" in schedule ? (schedule.days ?? EVERY_DAY) : WEEKDAYS;

export const morningBriefJob: Job = {
  name: "morning_brief",
  label: "Brief du matin (jours ouvrés, 7 h)",
  schedule: { dailyAt: "07:00", days: WEEKDAYS },
  run: async (state, requestedBy) => {
    const sentAt = new Date();
    const today = parisNow().date;
    let text = "";
    let toolCalls: { name: string; input: unknown }[] = [];
    let ai = false;
    if (isAiConfigured) {
      try {
        const result = await runWithTools({
          system: system(today),
          messages: [{ role: "user", content: "Prépare le brief de ce matin." }],
          effort: "medium",
        });
        text = result.text.trim();
        toolCalls = result.toolCalls;
        ai = true;
      } catch (error) {
        console.warn(
          `[jobs] morning brief without AI: ${error instanceof Error ? error.message : error}`,
        );
      }
    }
    if (!text) text = await plainBrief(today);

    const subject = `Brief du ${frenchDate(today)}`;
    await AppDataSource.query(
      `INSERT INTO activities (kind, text, data) VALUES ('morning_brief', $1, $2)`,
      [text, { date: today, subject, ai, toolCalls, recipients: env.BRIEF_RECIPIENTS }],
    );

    let sent = 0;
    if (requestedBy) {
      // Started by hand: for that person only, the team does not get a second email.
      await notifyRun(requestedBy, {
        title: "Brief du matin",
        question: "Quelles sont les priorités du jour ?",
        sentAt,
        answer: text,
        toolCalls,
      });
    } else if (env.BRIEF_RECIPIENTS.length && resend) {
      const { error } = await resend.emails.send({
        from: env.EMAIL_FROM,
        to: env.BRIEF_RECIPIENTS,
        subject,
        text: `${text}\n\n—\nLouha · prochain brief le ${frenchDate(nextDay(today, daysOf(state)))}`,
      });
      if (error) throw new Error(`brief stored but not sent: ${error.message}`);
      sent = env.BRIEF_RECIPIENTS.length;
    }
    return { date: today, ai, tools: toolCalls.length, sent, characters: text.length };
  },
};
