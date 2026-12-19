import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

/** Same-origin relay that adds the API token (app/api/[...path]/route.ts). */
const relayQuery = fetchBaseQuery({ baseUrl: "/api" });

const baseQuery: typeof relayQuery = async (args, api, extraOptions) => {
  const result = await relayQuery(args, api, extraOptions);
  if (result.error?.status === 401) window.location.assign("/connexion");
  return result;
};

/** Single RTK Query instance: every resource injects its endpoints here and shares the cache. */
export const baseApi = createApi({
  reducerPath: "api",
  baseQuery,
  keepUnusedDataFor: 300,
  endpoints: () => ({}),
});
