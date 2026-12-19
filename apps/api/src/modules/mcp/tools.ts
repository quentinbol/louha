/**
 * The Louha data tools, defined once: the MCP server (Claude, ChatGPT connectors) and the in-app
 * AI chat (/ai/chat) both use this list, so they always see the same data the same way.
 */
import { z } from "zod";
import { HttpError } from "../../common/http-error";
import { env } from "../../config/env";
import {
  getContractCard,
  getInbox,
  getLostContracts,
  getStats,
  getUpcomingRenewals,
} from "../brain/brain.service";
import { listTasks } from "../tasks/tasks.service";
import {
  getClientOverview,
  getDocument,
  getEmailThread,
  getSchedule,
  listDocuments,
  listEmails,
  searchAll,
  truncate,
} from "./mcp.queries";

export const LOUHA_INSTRUCTIONS = `Louha gives access to the data of Brévane Froid & Cuisine, a French refrigeration and
professional kitchen repair company with two branches (Paris/Gennevilliers and Lyon/Vénissieux).
Data covers Dec 2024 – Nov 2026, plus the technician schedule for Dec 1–5 2026. "Today" for the
data is ${env.REFERENCE_DATE}.

Main use: the contract guardian. Since 2023, maintenance contracts stop unless the client signs a
renewal proposal, and proposals are often never sent. Start with get_dashboard, then
list_upcoming_renewals (contracts about to expire), list_lost_contracts (expired, not renewed) and
get_contract (full card with a price comparison of the 4 options and the argument to use).
Figures are computed from the data: quote them with their source, never invent numbers.
Domain words are French (depannage = breakdown repair, revisite = return visit, preventive =
preventive visit, échu = expired). Answer in the user's language.`;

/** Reads a column of a raw SQL row. */
const field = (row: object, key: string) => (row as Record<string, unknown>)[key];

const branch = z.enum(["paris", "lyon"]).optional().describe("Filter on one branch");
const limit = (fallback: number, max: number) =>
  z
    .number()
    .int()
    .min(1)
    .max(max)
    .default(fallback)
    .describe(`Maximum results (default ${fallback})`);

const urlFor = (id: string) => {
  const [kind, ref] = id.split(":");
  if (kind === "contract") return `${env.PUBLIC_API_URL}/brain/contracts/${ref}`;
  if (kind === "client") return `${env.PUBLIC_API_URL}/clients/${ref}`;
  return `${env.PUBLIC_API_URL}/documents?slug=${ref}&language=en`;
};

export interface LouhaTool {
  name: string;
  title: string;
  description: string;
  /** Zod shape of the arguments (defaults applied before `run`). */
  input: z.ZodRawShape;
  // biome-ignore lint/suspicious/noExplicitAny: each tool narrows its own arguments in defineTool
  run: (args: any) => Promise<unknown>;
}

/** Types `run`'s arguments from the shape, then stores the tool in the shared list. */
const defineTool = <S extends z.ZodRawShape>(tool: {
  name: string;
  title: string;
  description: string;
  input: S;
  run: (args: z.infer<z.ZodObject<S>>) => Promise<unknown>;
}): LouhaTool => tool;

export const louhaTools: LouhaTool[] = [
  defineTool({
    name: "search",
    title: "Search",
    description:
      "Search clients (name, reference, SIRET, city), maintenance contracts (CT-…) and internal documents (memos, staff interviews). Returns ids to pass to fetch.",
    input: {
      query: z.string().min(1).describe("Text to search, e.g. 'Vasseur', 'CT-LY-1266', 'F-gas'"),
    },
    run: async ({ query }) => {
      const hits = await searchAll(query, 20);
      return {
        results: hits.map((hit) => ({ id: hit.id, title: hit.title, url: urlFor(hit.id) })),
      };
    },
  }),
  defineTool({
    name: "fetch",
    title: "Fetch",
    description:
      "Get the full content of a search result by id: 'client:CLI-10000', 'contract:CT-IDF-0751' or 'document:conditions_contrats_2026'.",
    input: { id: z.string().describe("Id returned by search") },
    run: async ({ id }) => {
      const [kind, ref] = id.split(":");
      if (!ref)
        throw new HttpError(400, `Invalid id "${id}": expected client:…, contract:… or document:…`);
      if (kind === "document") {
        const document = await getDocument(ref);
        return {
          id,
          title: document.title,
          text: document.content,
          url: urlFor(id),
          metadata: { kind: document.kind },
        };
      }
      const data = kind === "contract" ? await compactCard(ref) : await getClientOverview(ref);
      return { id, title: id, text: JSON.stringify(data), url: urlFor(id), metadata: { kind } };
    },
  }),
  defineTool({
    name: "get_dashboard",
    title: "Dashboard",
    description:
      "Key figures: lost contracts and their annual value, renewal rate with vs without a proposal, lost contracts per quarter, contracts expiring in 90 days, unanswered emails by category, visits planned this week at clients whose contract expired.",
    input: {},
    run: () => getStats(env.REFERENCE_DATE),
  }),
  defineTool({
    name: "list_upcoming_renewals",
    title: "Upcoming renewals",
    description:
      "Active contracts reaching their end date, riskiest first: days left, whether the renewal proposal was sent, preventive visits done vs due, risk level (critique, eleve, moyen, faible) and reasons.",
    input: {
      days: z.number().int().min(1).max(730).default(90).describe("Horizon in days (default 90)"),
      renewal: z
        .enum(["expresse", "tacite"])
        .default("expresse")
        .describe("expresse = stops unless renewed (default), tacite = renews automatically"),
      branch,
      risk: z
        .enum(["critique", "eleve", "moyen", "faible"])
        .optional()
        .describe("Only this risk level"),
      limit: limit(25, 200),
    },
    run: async ({ days, renewal, branch, risk, limit }) => {
      const result = await getUpcomingRenewals(env.REFERENCE_DATE, days, renewal);
      const data = result.data.filter(
        (c) => (!branch || field(c, "branch") === branch) && (!risk || c.risk === risk),
      );
      return { ...result, matching: data.length, data: data.slice(0, limit) };
    },
  }),
  defineTool({
    name: "list_lost_contracts",
    title: "Lost contracts",
    description:
      "Expired contracts that were not renewed, in win-back order: did the client write ('plus sous contrat'), visits since expiry, next planned visit and technician, and the argument to use (saving or service) from the price comparison.",
    input: {
      branch,
      onlyClientsWhoWrote: z
        .boolean()
        .default(false)
        .describe("Only clients who wrote that they are no longer covered"),
      limit: limit(25, 223),
    },
    run: async ({ branch, onlyClientsWhoWrote, limit }) => {
      const result = await getLostContracts(env.REFERENCE_DATE);
      const data = result.data.filter(
        (c) =>
          (!branch || field(c, "branch") === branch) &&
          (!onlyClientsWhoWrote || (field(c, "wrote") as { count: number }).count > 0),
      );
      return { ...result, matching: data.length, data: data.slice(0, limit) };
    },
  }),
  defineTool({
    name: "get_contract",
    title: "Contract card",
    description:
      "Full card of a maintenance contract: client, covered machines, renewal status, preventive visits, visits of the last 12 months, invoices, emails, and the price comparison of paying per visit vs Essentiel / Confort / Premium with the recommended argument and its sources.",
    input: { reference: z.string().describe("Contract reference, e.g. CT-LY-1266") },
    run: ({ reference }) => compactCard(reference),
  }),
  defineTool({
    name: "get_client",
    title: "Client",
    description:
      "Client overview: identity, contracts, machines by type, last visits, upcoming visits, and the same company in the other branch (same SIRET).",
    input: {
      reference: z
        .string()
        .describe(
          "Client reference: CLI-xxxxx (Paris) or 411LYxxxx (Lyon). Use search to find it.",
        ),
    },
    run: ({ reference }) => getClientOverview(reference),
  }),
  defineTool({
    name: "list_inbox",
    title: "Unanswered emails",
    description:
      "Unanswered customer emails linked to a client, newest first, with a verdict: client says they are no longer under contract, disputed invoice (checked against the contract that covered the invoice date), or contract request.",
    input: {
      category: z
        .enum(["plus_sous_contrat", "contestation_facture", "demande_contrat"])
        .optional()
        .describe("Only this category"),
      limit: limit(20, 100),
    },
    run: async ({ category, limit }) => {
      const inbox = await getInbox(category, 1, limit);
      return {
        ...inbox,
        data: inbox.data.map((m) => ({ ...m, body: truncate(field(m, "body")) })),
      };
    },
  }),
  defineTool({
    name: "list_emails",
    title: "Emails",
    description:
      "Search all stored emails, received and sent, newest first: by words, client or contract. Returns a short extract and the id to pass to get_email. For the customer emails to handle first, use list_inbox.",
    input: {
      query: z
        .string()
        .optional()
        .describe("Words in the subject, the text or an address, e.g. 'attestation'"),
      client: z.string().optional().describe("Client reference, e.g. CLI-16765 or 411LY1350"),
      contract: z.string().optional().describe("Contract reference, e.g. CT-LY-1266"),
      direction: z
        .enum(["inbound", "outbound"])
        .optional()
        .describe("inbound = received, outbound = sent by Brévane"),
      unanswered: z.boolean().default(false).describe("Only received emails without an answer"),
      limit: limit(20, 50),
    },
    run: listEmails,
  }),
  defineTool({
    name: "get_email",
    title: "Email",
    description:
      "One email in full with the rest of its conversation, the sender's address, the client and the contract. Use it to analyse what an email asks for, and before writing an answer.",
    input: {
      id: z.string().describe("Email id from list_emails or list_inbox, or its reference (M…)"),
    },
    run: ({ id }) => getEmailThread(id),
  }),
  defineTool({
    name: "get_schedule",
    title: "Technician schedule",
    description:
      "Visits planned on a day (the data has Dec 1–5 2026), with the technician, machine, the client's contract situation (sous_contrat, contrat_echu, sans_contrat) and breakdowns in the last 12 months. Useful to tell a technician to propose a contract on site.",
    input: {
      date: z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}$/)
        .describe("Day, e.g. 2026-12-03"),
      branch,
      technician: z.string().optional().describe("Technician name or employee id (E094)"),
    },
    run: ({ date, branch, technician }) => getSchedule(date, branch, technician),
  }),
  defineTool({
    name: "list_tasks",
    title: "Tasks and calendar",
    description:
      "The team's to-do calendar: tasks with a due date (renewal proposals to validate, deadlines found in customer emails and Teams messages, manual tasks), linked to the client and contract. Overdue open tasks are included when `from` is given.",
    input: {
      from: z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}$/)
        .optional()
        .describe("First day, e.g. 2026-12-19"),
      to: z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}$/)
        .optional()
        .describe("Last day"),
      status: z
        .enum(["a_faire", "fait", "annule"])
        .default("a_faire")
        .describe("Default: open tasks"),
      limit: limit(50, 200),
    },
    run: ({ from, to, status, limit }) => listTasks({ from, to, status, limit, withOverdue: true }),
  }),
  defineTool({
    name: "list_documents",
    title: "Company documents",
    description:
      "Internal memos (contract terms, 2026 rate card, safeguard procedure, board minutes…) and 15 staff interviews. Read one with fetch('document:<slug>').",
    input: {},
    run: () => listDocuments(),
  }),
];

/** Contract card trimmed for an AI context window. */
const compactCard = async (reference: string) => {
  const card = await getContractCard(reference, env.REFERENCE_DATE);
  return {
    ...card,
    visits: card.visits.slice(0, 20).map((v) => ({ ...v, report: truncate(v.report, 200) })),
    invoices: card.invoices.slice(0, 20),
    emails: card.emails.slice(0, 10).map((e) => ({ ...e, body: truncate(e.body) })),
  };
};
