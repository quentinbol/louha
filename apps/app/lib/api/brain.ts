import { baseApi } from "./base-api";
import type {
  ContractCard,
  LostContractsResponse,
  Proposal,
  ProposalChanges,
  RenewalsResponse,
} from "./brain-types";
import type { One, Page } from "./types";

const ref = (id: string) => encodeURIComponent(id);

/** Computed views of the contract guardian (/brain) and the renewal proposals. */
export const brainApi = baseApi.enhanceEndpoints({ addTagTypes: ["Proposal"] }).injectEndpoints({
  endpoints: (build) => ({
    getRenewals: build.query<RenewalsResponse, void>({ query: () => "/brain/echeances" }),
    getLostContracts: build.query<LostContractsResponse, void>({ query: () => "/brain/perdus" }),
    getContractCard: build.query<ContractCard, string>({
      query: (reference) => `/brain/contracts/${ref(reference)}`,
    }),
    /** Newest first. shortcut: only the 500 latest proposals, paginate if the app ever has more. */
    listProposals: build.query<Proposal[], void>({
      query: () => ({ url: "/proposals", params: { limit: 500, sort: "-createdAt" } }),
      transformResponse: (response: Page<Proposal>) => response.data,
      providesTags: ["Proposal"],
    }),
    /** Creates the proposal when there is no id yet, updates it otherwise. */
    saveProposal: build.mutation<Proposal, { id?: string; changes: ProposalChanges }>({
      query: ({ id, changes }) =>
        id
          ? { url: `/proposals/${ref(id)}`, method: "PATCH", body: changes }
          : { url: "/proposals", method: "POST", body: changes },
      transformResponse: (response: One<Proposal>) => response.data,
      invalidatesTags: ["Proposal"],
    }),
    /** Emails a validated proposal to the client and marks it sent. */
    sendProposal: build.mutation<{ redirected: boolean }, string>({
      query: (id) => ({ url: `/brain/proposals/${ref(id)}/send`, method: "POST" }),
      invalidatesTags: ["Proposal"],
    }),
  }),
});

export const {
  useGetRenewalsQuery,
  useGetLostContractsQuery,
  useGetContractCardQuery,
  useListProposalsQuery,
  useSaveProposalMutation,
  useSendProposalMutation,
} = brainApi;
