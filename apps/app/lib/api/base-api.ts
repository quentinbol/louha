import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

/** Same-origin relay that adds the API token (app/api/[...path]/route.ts). */
const baseQuery = fetchBaseQuery({ baseUrl: "/api" });

/** Single RTK Query instance: every resource injects its endpoints here and shares the cache. */
export const baseApi = createApi({
  reducerPath: "api",
  baseQuery,
  keepUnusedDataFor: 300,
  endpoints: () => ({}),
});
