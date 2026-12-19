import type { FetchBaseQueryError } from "@reduxjs/toolkit/query";
import { baseApi } from "./base-api";
import type { Branch, ContractStatus, ContractTier, Page } from "./types";

export const INBOX_CATEGORIES = [
  "plus_sous_contrat",
  "contestation_facture",
  "demande_contrat",
] as const;
export type InboxCategory = (typeof INBOX_CATEGORIES)[number];

/** What the API advises for the message, from the contract and the cited invoice. */
export type InboxAction =
  | "proposer_renouvellement"
  | "rassurer"
  | "proposer_contrat"
  | "verifier"
  | "avoir_probable"
  | "contestation_non_fondee"
  | "preparer_proposition"
  | "repondre";

/** An unanswered inbound customer email, linked to its client (GET /brain/inbox). */
export interface InboxMessage {
  id: string;
  reference: string;
  mailbox: string;
  sentAt: string;
  from: string;
  subject: string;
  body: string;
  category: InboxCategory;
  threadKey: string;
  client: { id: string; reference: string; name: string; branch: Branch };
  /** The client's contract with the latest end date. */
  latestContract: {
    id: string;
    reference: string;
    tier: ContractTier;
    status: ContractStatus;
    endDate: string | null;
  } | null;
  /** The invoice cited in the subject, and the contract that covered its date. */
  invoice: {
    reference: string;
    issuedOn: string;
    amount: number;
    category: string;
    coveredBy: { reference: string; tier: ContractTier } | null;
  } | null;
  verdict: { action: InboxAction; detail: string };
}

export interface InboxParams {
  category?: InboxCategory;
  page: number;
  limit: number;
}

export const inboxApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getInbox: build.query<Page<InboxMessage>, InboxParams>({
      query: (params) => ({ url: "/brain/inbox", params }),
    }),
    /** Number of unanswered messages per category: one request of a single row each. */
    getInboxCounts: build.query<Record<InboxCategory, number>, void>({
      async queryFn(_arg, _api, _extra, baseQuery) {
        const results = await Promise.all(
          INBOX_CATEGORIES.map((category) =>
            baseQuery({ url: "/brain/inbox", params: { category, limit: 1 } }),
          ),
        );
        const failed = results.find((result) => result.error);
        if (failed) return { error: failed.error as FetchBaseQueryError };
        const totals = results.map((result) => (result.data as Page<InboxMessage>).meta.total);
        return {
          data: Object.fromEntries(INBOX_CATEGORIES.map((c, i) => [c, totals[i]])) as Record<
            InboxCategory,
            number
          >,
        };
      },
    }),
  }),
});

export const { useGetInboxQuery, useGetInboxCountsQuery } = inboxApi;
