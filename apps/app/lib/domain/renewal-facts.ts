import type { ContractCard, Facts } from "@/lib/api/brain-types";
import { TIER_LABEL } from "./contract";

/** The figures a renewal email may quote, read from the contract card the API computes. */
export function contractFacts(card: ContractCard): Facts {
  const { contract, client, status, simulation, sources } = card;
  const { argument, basis } = simulation;
  const nextVisit = card.nextVisits.find((visit) => visit.scheduled_date)?.scheduled_date;
  const window = sources.window ?? "12 mois";

  const facts: Facts = {
    client: { label: "Client", value: client.name, kind: "texte", source: "Fiche client" },
    clientReference: {
      label: "Code client",
      value: client.reference,
      kind: "texte",
      source: "Fiche client",
    },
    contract: {
      label: "Contrat",
      value: contract.reference,
      kind: "texte",
      source: sources.contract,
    },
    tier: {
      label: "Formule actuelle",
      value: TIER_LABEL[contract.tier],
      kind: "texte",
      source: sources.contract,
    },
    annualPrice: {
      label: "Montant annuel",
      value: contract.annual_price,
      kind: "montant",
      source: sources.contract,
    },
    endDate: {
      label: "Fin du contrat",
      value: status.endDate,
      kind: "date",
      source: sources.contract,
    },
    days:
      status.daysLeft >= 0
        ? {
            label: "Jours avant l'échéance",
            value: status.daysLeft,
            kind: "nombre",
            source: `Calcul au ${card.asOf}`,
          }
        : {
            label: "Jours depuis l'échéance",
            value: -status.daysLeft,
            kind: "nombre",
            source: `Calcul au ${card.asOf}`,
          },
    equipment: {
      label: "Machines sous contrat",
      value: contract.equipment_count,
      kind: "nombre",
      source: sources.contract,
    },
    months: { label: "Mois analysés", value: 12, kind: "nombre", source: window },
    visits: {
      label: "Interventions sur 12 mois",
      value: basis.visits,
      kind: "nombre",
      source: sources.interventions,
    },
    preventivesDone: {
      label: "Préventives faites",
      value: status.preventivesDone,
      kind: "nombre",
      source: sources.visits,
    },
    preventivesDue: {
      label: "Préventives prévues par an",
      value: status.preventivesDue,
      kind: "nombre",
      source: sources.plans,
    },
    breakdowns: {
      label: "Dépannages sur 12 mois",
      value: status.breakdowns12Months,
      kind: "nombre",
      source: sources.visits,
    },
    leakChecksDone: {
      label: "Contrôles d'étanchéité faits",
      value: basis.leakChecksDone,
      kind: "nombre",
      source: sources.machines,
    },
    leakChecksRequired: {
      label: "Contrôles d'étanchéité dus",
      value: basis.leakChecksRequired,
      kind: "nombre",
      source: sources.machines,
    },
    payPerVisit: {
      label: "Coût sans contrat sur 12 mois",
      value: simulation.payPerVisit,
      kind: "montant",
      source: sources.rateCard,
    },
  };

  for (const [tier, cost] of Object.entries(simulation.plans) as [
    keyof typeof TIER_LABEL,
    number,
  ][])
    facts[`plan_${tier}`] = {
      label: `Coût formule ${TIER_LABEL[tier]} sur 12 mois`,
      value: cost,
      kind: "montant",
      source: sources.plans,
    };

  facts.argument =
    argument.type === "economie"
      ? {
          label: `Économie formule ${TIER_LABEL[argument.plan]} vs sans contrat`,
          value: argument.saving,
          kind: "montant",
          source: sources.plans,
        }
      : {
          label: `Surcoût formule ${TIER_LABEL[argument.plan]} vs sans contrat`,
          value: argument.extraCost,
          kind: "montant",
          source: sources.plans,
        };

  if (client.contact_name)
    facts.contact = {
      label: "Contact",
      value: client.contact_name,
      kind: "texte",
      source: "Fiche client",
    };
  if (nextVisit)
    facts.nextVisit = {
      label: "Prochaine visite planifiée",
      value: nextVisit,
      kind: "date",
      source: sources.visits,
    };

  return facts;
}
