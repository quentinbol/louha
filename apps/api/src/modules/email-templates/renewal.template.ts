import { env } from "../../config/env";
import { getContractCard } from "../brain/brain.service";
import { PLANS, type PlanName } from "../brain/pricing";
import type { TemplateValues } from "./template.engine";

const PLAN_LABELS: Record<PlanName, string> = {
  essentiel: "Essentiel",
  confort: "Confort",
  premium: "Premium",
};

/** "2026-11-01" -> "01/11/2026" */
const formatDate = (date: string) => date.split("-").reverse().join("/");

/** "1 290 €", "1 290,50 €" */
const formatPrice = (price: number) =>
  new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR",
    trailingZeroDisplay: "stripIfInteger",
  }).format(price);

/** "3 mois" from two months on, "45 jours" below. Null once the contract has ended. */
export const formatTimeLeft = (days: number) => {
  if (days < 0) return null;
  if (days === 0) return "aujourd'hui";
  if (days < 60) return `${days} jour${days > 1 ? "s" : ""}`;
  return `${Math.round(days / 30.44)} mois`;
};

export interface RenewalContext {
  /** UUID or reference (CT-IDF-0751) */
  contract: string;
  /** Proposed plan and price. Defaults to the current ones. */
  proposal?: { tier: PlanName; annualPrice: number | null };
  senderName: string;
}

export const renewalTemplate = {
  label: "Email de renouvellement",
  variables: {
    client_name: { label: "Nom du client", example: "Boulangerie Vasseur" },
    contact_name: {
      label: "Nom du contact (à défaut, nom du client)",
      example: "Claire Vasseur",
    },
    contract_reference: { label: "Référence du contrat", example: "CT-IDF-0751" },
    end_date: { label: "Date d'échéance du contrat", example: "28/02/2027" },
    time_left: { label: "Temps restant avant l'échéance", example: "3 mois" },
    contract_duration: { label: "Durée du nouveau contrat", example: "12 mois" },
    current_plan: { label: "Formule actuelle", example: "Essentiel" },
    current_price: { label: "Prix annuel actuel (HT)", example: "540 €" },
    new_plan: { label: "Formule proposée", example: "Confort" },
    new_price: { label: "Prix annuel proposé (HT)", example: "1 110 €" },
    preventive_visits: {
      label: "Visites préventives par an (formule proposée)",
      example: "2",
    },
    response_time: {
      label: "Délai d'intervention (formule proposée)",
      example: "24 h ouvrées",
    },
    equipment_count: { label: "Nombre de machines couvertes", example: "2" },
    breakdowns_12_months: { label: "Pannes traitées sur 12 mois", example: "3" },
    preventives_done: { label: "Visites préventives faites sur 12 mois", example: "1" },
    cost_without_contract: {
      label: "Coût des interventions sur 12 mois, sans contrat (HT)",
      example: "915 €",
    },
    sender_name: { label: "Nom de la personne qui envoie l'email", example: "Anne Durand" },
  },
  subject: "Renouvellement de votre contrat {{ contract_reference }}",
  body: `Bonjour {{ contact_name }},

Votre contrat de maintenance {{ contract_reference }} (formule {{ current_plan }}) a pour échéance le {{ end_date }}.

Nous vous proposons de le renouveler pour {{ contract_duration }} avec la formule {{ new_plan }}, au prix de {{ new_price }} HT par an :
- machines couvertes : {{ equipment_count }}
- visites préventives par an : {{ preventive_visits }}
- délai d'intervention : {{ response_time }}

Pour accepter cette proposition ou nous poser une question, il vous suffit de répondre à cet email.

Cordialement,
{{ sender_name }}`,
  resolve: async ({ contract: ref, proposal, senderName }: RenewalContext) => {
    const { contract, client, status, simulation } = await getContractCard(ref, env.REFERENCE_DATE);
    const currentPlan = contract.tier as PlanName;
    const currentPrice = contract.annual_price as number;
    const newPlan = proposal?.tier ?? currentPlan;
    const clientName = client.name as string;
    return {
      client_name: clientName,
      contact_name: (client.contact_name as string | null)?.trim() || clientName,
      contract_reference: contract.reference as string | null,
      end_date: formatDate(status.endDate),
      time_left: formatTimeLeft(status.daysLeft),
      contract_duration: "12 mois",
      current_plan: PLAN_LABELS[currentPlan],
      current_price: formatPrice(currentPrice),
      new_plan: PLAN_LABELS[newPlan],
      new_price: formatPrice(proposal?.annualPrice ?? currentPrice),
      preventive_visits: String(PLANS[newPlan].preventives),
      response_time: PLANS[newPlan].responseTime,
      equipment_count: String(contract.equipment_count),
      breakdowns_12_months: String(status.breakdowns12Months),
      preventives_done: String(status.preventivesDone),
      cost_without_contract: formatPrice(simulation.payPerVisit),
      sender_name: senderName,
    } satisfies TemplateValues & Record<keyof typeof renewalTemplate.variables, string | null>;
  },
};
