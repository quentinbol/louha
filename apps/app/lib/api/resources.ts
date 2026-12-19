import type { FetchBaseQueryError } from "@reduxjs/toolkit/query";
import { baseApi } from "./base-api";
import type {
  Client,
  Contract,
  Email,
  Employee,
  Equipment,
  Intervention,
  ListParams,
  One,
  Page,
} from "./types";

const ref = (id: string) => encodeURIComponent(id);

/** Largest page the API serves. */
const PAGE_MAX = 500;

/** Read endpoints over the generic CRUD routes of the API. */
export const resourcesApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getClient: build.query<Client, string>({
      query: (id) => `/clients/${ref(id)}`,
      transformResponse: (response: One<Client>) => response.data,
    }),
    listContracts: build.query<Page<Contract>, ListParams>({
      query: (params) => ({ url: "/contracts", params }),
    }),
    /** Every contract with its client (about 1 700 rows), fetched page by page in parallel. */
    listAllContracts: build.query<Contract[], void>({
      async queryFn(_arg, _api, _extra, baseQuery) {
        const fetchPage = async (page: number) => {
          const result = await baseQuery({
            url: "/contracts",
            params: { include: "client", limit: PAGE_MAX, page },
          });
          if (result.error) throw result.error;
          return result.data as Page<Contract>;
        };
        try {
          const first = await fetchPage(1);
          const others = await Promise.all(
            Array.from({ length: first.meta.pages - 1 }, (_, i) => fetchPage(i + 2)),
          );
          return { data: [first, ...others].flatMap((page) => page.data) };
        } catch (error) {
          return { error: error as FetchBaseQueryError };
        }
      },
    }),
    listEquipment: build.query<Page<Equipment>, ListParams>({
      query: (params) => ({ url: "/equipment", params }),
    }),
    listInterventions: build.query<Page<Intervention>, ListParams>({
      query: (params) => ({ url: "/interventions", params }),
    }),
    listEmails: build.query<Page<Email>, ListParams>({
      query: (params) => ({ url: "/emails", params }),
    }),
    getEmployee: build.query<Employee, string>({
      query: (id) => `/employees/${ref(id)}`,
      transformResponse: (response: One<Employee>) => response.data,
    }),
  }),
});

export const {
  useGetClientQuery,
  useListContractsQuery,
  useListAllContractsQuery,
  useListEquipmentQuery,
  useListInterventionsQuery,
  useListEmailsQuery,
  useGetEmployeeQuery,
} = resourcesApi;
