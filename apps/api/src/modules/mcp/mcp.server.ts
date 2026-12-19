import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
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
import {
  getClientOverview,
  getDocument,
  getSchedule,
  listDocuments,
  searchAll,
  truncate,
} from "./mcp.queries";

const INSTRUCTIONS = `Louha gives access to the data of Brévane Froid & Cuisine, a French refrigeration and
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

const READ_ONLY = { readOnlyHint: true, openWorldHint: false } as const;

const json = (data: unknown) => ({
  content: [{ type: "text" as const, text: JSON.stringify(data) }],
});

/** Turns expected errors (not found…) into a readable tool error instead of a crash. */
const safely =
  <A>(handler: (args: A) => Promise<unknown>) =>
  async (args: A) => {
    try {
      return json(await handler(args));
    } catch (error) {
      if (error instanceof HttpError) {
        return { content: [{ type: "text" as const, text: error.message }], isError: true };
      }
      throw error;
    }
  };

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

/** One server per request (stateless): cheap, and nothing is shared between users. */
export const createMcpServer = () => {
  const server = new McpServer(
    { name: "louha", title: "Louha — Brévane contract guardian", version: "0.1.0" },
    { instructions: INSTRUCTIONS },
  );

  // Search / fetch: the pair ChatGPT connectors and deep research look for.
  server.registerTool(
    "search",
    {
      title: "Search",
      description:
        "Search clients (name, reference, SIRET, city), maintenance contracts (CT-…) and internal documents (memos, staff interviews). Returns ids to pass to fetch.",
      inputSchema: {
        query: z.string().min(1).describe("Text to search, e.g. 'Vasseur', 'CT-LY-1266', 'F-gas'"),
      },
      annotations: READ_ONLY,
    },
    safely(async ({ query }) => {
      const hits = await searchAll(query, 20);
      return {
        results: hits.map((hit) => ({ id: hit.id, title: hit.title, url: urlFor(hit.id) })),
      };
    }),
  );

  server.registerTool(
    "fetch",
    {
      title: "Fetch",
      description:
        "Get the full content of a search result by id: 'client:CLI-10000', 'contract:CT-IDF-0751' or 'document:conditions_contrats_2026'.",
      inputSchema: { id: z.string().describe("Id returned by search") },
      annotations: READ_ONLY,
    },
    safely(async ({ id }) => {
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
    }),
  );

  server.registerTool(
    "get_dashboard",
    {
      title: "Dashboard",
      description:
        "Key figures: lost contracts and their annual value, renewal rate with vs without a proposal, lost contracts per quarter, contracts expiring in 90 days, unanswered emails by category, visits planned this week at clients whose contract expired.",
      inputSchema: {},
      annotations: READ_ONLY,
    },
    safely(() => getStats(env.REFERENCE_DATE)),
  );

  server.registerTool(
    "list_upcoming_renewals",
    {
      title: "Upcoming renewals",
      description:
        "Active contracts reaching their end date, riskiest first: days left, whether the renewal proposal was sent, preventive visits done vs due, risk level (critique, eleve, moyen, faible) and reasons.",
      inputSchema: {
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
      annotations: READ_ONLY,
    },
    safely(async ({ days, renewal, branch, risk, limit }) => {
      const result = await getUpcomingRenewals(env.REFERENCE_DATE, days, renewal);
      const data = result.data.filter(
        (c) => (!branch || field(c, "branch") === branch) && (!risk || c.risk === risk),
      );
      return { ...result, matching: data.length, data: data.slice(0, limit) };
    }),
  );

  server.registerTool(
    "list_lost_contracts",
    {
      title: "Lost contracts",
      description:
        "Expired contracts that were not renewed, in win-back order: did the client write ('plus sous contrat'), visits since expiry, next planned visit and technician, and the argument to use (saving or service) from the price comparison.",
      inputSchema: {
        branch,
        onlyClientsWhoWrote: z
          .boolean()
          .default(false)
          .describe("Only clients who wrote that they are no longer covered"),
        limit: limit(25, 223),
      },
      annotations: READ_ONLY,
    },
    safely(async ({ branch, onlyClientsWhoWrote, limit }) => {
      const result = await getLostContracts(env.REFERENCE_DATE);
      const data = result.data.filter(
        (c) =>
          (!branch || field(c, "branch") === branch) &&
          (!onlyClientsWhoWrote || (field(c, "wrote") as { count: number }).count > 0),
      );
      return { ...result, matching: data.length, data: data.slice(0, limit) };
    }),
  );

  server.registerTool(
    "get_contract",
    {
      title: "Contract card",
      description:
        "Full card of a maintenance contract: client, covered machines, renewal status, preventive visits, visits of the last 12 months, invoices, emails, and the price comparison of paying per visit vs Essentiel / Confort / Premium with the recommended argument and its sources.",
      inputSchema: { reference: z.string().describe("Contract reference, e.g. CT-LY-1266") },
      annotations: READ_ONLY,
    },
    safely(({ reference }) => compactCard(reference)),
  );

  server.registerTool(
    "get_client",
    {
      title: "Client",
      description:
        "Client overview: identity, contracts, machines by type, last visits, upcoming visits, and the same company in the other branch (same SIRET).",
      inputSchema: {
        reference: z
          .string()
          .describe(
            "Client reference: CLI-xxxxx (Paris) or 411LYxxxx (Lyon). Use search to find it.",
          ),
      },
      annotations: READ_ONLY,
    },
    safely(({ reference }) => getClientOverview(reference)),
  );

  server.registerTool(
    "list_inbox",
    {
      title: "Unanswered emails",
      description:
        "Unanswered customer emails linked to a client, newest first, with a verdict: client says they are no longer under contract, disputed invoice (checked against the contract that covered the invoice date), or contract request.",
      inputSchema: {
        category: z
          .enum(["plus_sous_contrat", "contestation_facture", "demande_contrat"])
          .optional()
          .describe("Only this category"),
        limit: limit(20, 100),
      },
      annotations: READ_ONLY,
    },
    safely(async ({ category, limit }) => {
      const inbox = await getInbox(category, 1, limit);
      return {
        ...inbox,
        data: inbox.data.map((m) => ({ ...m, body: truncate(field(m, "body")) })),
      };
    }),
  );

  server.registerTool(
    "get_schedule",
    {
      title: "Technician schedule",
      description:
        "Visits planned on a day (the data has Dec 1–5 2026), with the technician, machine, the client's contract situation (sous_contrat, contrat_echu, sans_contrat) and breakdowns in the last 12 months. Useful to tell a technician to propose a contract on site.",
      inputSchema: {
        date: z
          .string()
          .regex(/^\d{4}-\d{2}-\d{2}$/)
          .describe("Day, e.g. 2026-12-03"),
        branch,
        technician: z.string().optional().describe("Technician name or employee id (E094)"),
      },
      annotations: READ_ONLY,
    },
    safely(({ date, branch, technician }) => getSchedule(date, branch, technician)),
  );

  server.registerTool(
    "list_documents",
    {
      title: "Company documents",
      description:
        "Internal memos (contract terms, 2026 rate card, safeguard procedure, board minutes…) and 15 staff interviews. Read one with fetch('document:<slug>').",
      inputSchema: {},
      annotations: READ_ONLY,
    },
    safely(() => listDocuments()),
  );

  return server;
};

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
