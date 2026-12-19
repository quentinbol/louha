import { addDays, parisNow, parisTimestamp } from "../../common/paris-time";
import { env } from "../../config/env";
import { AppDataSource } from "../../database/data-source";
import { isAiConfigured } from "../ai/ai.client";
import { generateText } from "../ai/ai.service";
import { getContractCard, getUpcomingRenewals } from "../brain/brain.service";
import { createTaskOnce, taskExists } from "../tasks/tasks.service";
import type { Job } from "./scheduler";

/**
 * Contract guardian, every morning: each "expresse" contract ending within 60 days with no
 * renewal proposal gets a draft proposal (recommended plan and price from the price comparison;
 * the wording comes from the company's renewal email template) and a dated task to validate and
 * send it. Claude writes the internal argument for the person who validates; without Claude, a
 * plain summary of the figures is used. Nothing is sent: a person validates first.
 */

const LEAD_DAYS = 60;
/** Bounds the Claude calls per run; the rest is picked up the next day. */
const MAX_PER_RUN = 40;

type Card = Awaited<ReturnType<typeof getContractCard>>;

const euros = (value: number) => `${Math.round(value).toLocaleString("fr-FR")} €`;

const plainPitch = (card: Card) => {
  const { argument, plans, payPerVisit } = card.simulation;
  const price = plans[argument.plan];
  const lines = [
    `Formule recommandée : ${argument.plan} à ${euros(price)} HT/an.`,
    argument.type === "economie"
      ? `Sans contrat, ses interventions des 12 derniers mois auraient coûté ${euros(payPerVisit)} : économie de ${euros(argument.saving)}.`
      : `Le contrat coûte ${euros(argument.extraCost)} de plus que le paiement à l'intervention, mais : ${argument.reasons.join(" ; ")}.`,
    `${card.status.breakdowns12Months} panne(s) sur 12 mois, ${card.status.preventivesDone}/${card.status.preventivesDue} préventive(s) faite(s).`,
  ];
  return lines.join("\n");
};

const aiPitch = async (card: Card) => {
  const facts = {
    client: card.client,
    contract: {
      reference: card.contract.reference,
      tier: card.contract.tier,
      annualPrice: card.contract.annualPrice,
    },
    status: card.status,
    simulation: {
      plans: card.simulation.plans,
      payPerVisit: card.simulation.payPerVisit,
      argument: card.simulation.argument,
    },
    lastVisits: card.visits
      .slice(0, 8)
      .map((v) => ({ date: v.date, type: v.type, report: String(v.report ?? "").slice(0, 160) })),
  };
  const { text } = await generateText({
    system: `Tu prépares l'argumentaire interne d'un commercial de Brévane Froid & Cuisine avant qu'il valide une proposition de renouvellement de contrat de maintenance.
Réponds en français, 3 puces courtes au maximum, sans formule de politesse. Chaque chiffre doit venir des faits fournis ; n'invente rien.`,
    messages: [{ role: "user", content: `Faits (JSON) :\n${JSON.stringify(facts)}` }],
    effort: "low",
  });
  return text.trim();
};

export const renewalDraftsJob: Job = {
  name: "renewal_drafts",
  label: "Brouillons de renouvellement (contrats échéant sous 60 jours)",
  schedule: { dailyAt: "06:30" },
  run: async () => {
    const asOf = env.REFERENCE_DATE;
    const upcoming = await getUpcomingRenewals(asOf, LEAD_DAYS, "expresse");
    const candidates = upcoming.data.filter((c) => !c.proposalSent && c.daysLeft >= 0);

    const withOpenProposal = new Set<string>(
      (
        await AppDataSource.query(
          `SELECT DISTINCT contract_id FROM proposals WHERE status IN ('brouillon', 'validee', 'envoyee')`,
        )
      ).map((row: { contract_id: string }) => row.contract_id),
    );

    let created = 0;
    let usedAi = 0;
    let skipped = 0;
    for (const contract of candidates) {
      if (created >= MAX_PER_RUN) break;
      const row = contract as unknown as {
        id: string;
        reference: string;
        endDate: string;
        client: { id: string; name: string };
      };
      const sourceKey = `renewal:${row.id}:${row.endDate}`;
      if (withOpenProposal.has(row.id) || (await taskExists(sourceKey))) {
        skipped += 1;
        continue;
      }

      const card = await getContractCard(row.reference, asOf);
      const { argument, plans } = card.simulation;
      let pitch = plainPitch(card);
      if (isAiConfigured) {
        try {
          pitch = await aiPitch(card);
          usedAi += 1;
        } catch (error) {
          console.warn(
            `[jobs] renewal pitch for ${row.reference} without AI: ${error instanceof Error ? error.message : error}`,
          );
        }
      }

      await AppDataSource.transaction(async (manager) => {
        const [proposal] = await manager.query(
          `INSERT INTO proposals (contract_id, client_id, status, tier, annual_price, facts)
           VALUES ($1, $2, 'brouillon', $3, $4, $5) RETURNING id`,
          [
            row.id,
            row.client.id,
            argument.plan,
            plans[argument.plan],
            {
              source: "renewal_drafts",
              argument,
              plans,
              payPerVisit: card.simulation.payPerVisit,
              pitch,
            },
          ],
        );
        // Validate and send 30 days before the end date, or today if that is already past.
        const today = parisNow().date;
        const due = addDays(row.endDate, -30) > today ? addDays(row.endDate, -30) : today;
        const id = await createTaskOnce(
          {
            title: `Valider et envoyer la proposition ${row.reference} — ${row.client.name}`,
            description: `${pitch}\n\nLe brouillon utilise le modèle d'email de renouvellement. Échéance du contrat : ${row.endDate}.`,
            kind: "renouvellement",
            priority:
              contract.risk === "critique" || contract.risk === "eleve" ? "haute" : "normale",
            dueAt: parisTimestamp(due, "09:00"),
            allDay: true,
            source: "renewal_drafts",
            sourceKey,
            clientId: row.client.id,
            contractId: row.id,
            proposalId: proposal.id,
            data: { risk: contract.risk, reasons: contract.reasons, daysLeft: contract.daysLeft },
          },
          manager,
        );
        if (!id) throw new Error("task already exists"); // rolls back the proposal
      });
      created += 1;
    }
    return { asOf, candidates: candidates.length, created, usedAi, skipped };
  },
};
