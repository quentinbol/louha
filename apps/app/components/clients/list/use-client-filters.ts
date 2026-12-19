"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { type ClientFilters, parseFilters, toQuery } from "./client-filters";

/**
 * Filters read from the URL once, then kept in state and mirrored in the URL, so going back from
 * a client page restores them. A change of filter goes back to page 1.
 */
export function useClientFilters() {
  const searchParams = useSearchParams();
  const [filters, setFilters] = useState(() => parseFilters(searchParams));

  const update = (change: Partial<ClientFilters>) => {
    const next = { ...filters, page: 1, ...change };
    setFilters(next);
    const query = toQuery(next);
    window.history.replaceState(null, "", query ? `?${query}` : window.location.pathname);
  };

  return [filters, update] as const;
}
