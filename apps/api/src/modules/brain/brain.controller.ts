import { Elysia, t } from "elysia";
import { env } from "../../config/env";
import {
  getContractCard,
  getInbox,
  getLostContracts,
  getStats,
  getUpcomingRenewals,
  signProposal,
} from "./brain.service";

const asOf = t.Optional(
  t.String({ format: "date", description: "Reference date (default REFERENCE_DATE, 2026-12-01)" }),
);

/** Contract guardian: computed views over the data. */
export const brainController = new Elysia({ prefix: "/brain", tags: ["brain"] })
  .get("/stats", ({ query }) => getStats(query.asOf ?? env.REFERENCE_DATE), {
    query: t.Object({ asOf }),
    detail: { summary: "Dashboard figures (lost contracts, renewal rates, upcoming, inbox)" },
  })
  .get(
    "/echeances",
    ({ query }) =>
      getUpcomingRenewals(
        query.asOf ?? env.REFERENCE_DATE,
        query.days ?? 90,
        query.renewal ?? "expresse",
      ),
    {
      query: t.Object({
        asOf,
        days: t.Optional(
          t.Numeric({ minimum: 1, maximum: 730, description: "Horizon in days (default 90)" }),
        ),
        renewal: t.Optional(t.Union([t.Literal("expresse"), t.Literal("tacite")])),
      }),
      detail: {
        summary:
          "Active contracts reaching their end date, with proposal status, preventives and risk",
      },
    },
  )
  .get("/perdus", ({ query }) => getLostContracts(query.asOf ?? env.REFERENCE_DATE), {
    query: t.Object({ asOf }),
    detail: {
      summary: "Expired contracts: did the client write, visits since, next visit, argument",
    },
  })
  .get(
    "/contracts/:ref",
    ({ params, query }) => getContractCard(params.ref, query.asOf ?? env.REFERENCE_DATE),
    {
      params: t.Object({ ref: t.String({ description: "UUID or reference (CT-IDF-0751)" }) }),
      query: t.Object({ asOf }),
      detail: { summary: "Full contract card with 4-option simulation, argument and sources" },
    },
  )
  .get("/inbox", ({ query }) => getInbox(query.category, query.page ?? 1, query.limit ?? 50), {
    query: t.Object({
      category: t.Optional(
        t.String({
          description: "plus_sous_contrat, contestation_facture, demande_contrat (comma-separated)",
        }),
      ),
      page: t.Optional(t.Numeric({ minimum: 1 })),
      limit: t.Optional(t.Numeric({ minimum: 1, maximum: 200 })),
    }),
    detail: { summary: "Unanswered customer emails linked to a client, with a verdict" },
  })
  .post("/proposals/:id/sign", ({ params }) => signProposal(params.id), {
    params: t.Object({ id: t.String() }),
    detail: { summary: "Client signs: proposal signed, contract active again for a new term" },
  });
