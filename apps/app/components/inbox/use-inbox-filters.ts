"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { INBOX_CATEGORIES, type InboxCategory } from "@/lib/api/inbox";

export const PAGE_SIZES = [10, 20, 50] as const;
const DEFAULT_SIZE = PAGE_SIZES[1];

export interface InboxFilters {
  category: InboxCategory | null;
  page: number;
  pageSize: number;
}

/**
 * Category and page read from the URL once, then kept in state and mirrored in the URL, so going
 * back from a client page restores them. A change of filter goes back to page 1.
 */
export function useInboxFilters() {
  const searchParams = useSearchParams();
  const [filters, setFilters] = useState<InboxFilters>(() => {
    const size = Number(searchParams.get("taille"));
    return {
      category: INBOX_CATEGORIES.find((c) => c === searchParams.get("categorie")) ?? null,
      page: Math.max(1, Math.floor(Number(searchParams.get("page"))) || 1),
      pageSize: PAGE_SIZES.find((s) => s === size) ?? DEFAULT_SIZE,
    };
  });

  const update = (change: Partial<InboxFilters>) => {
    const next = { ...filters, page: 1, ...change };
    setFilters(next);
    const query = new URLSearchParams();
    if (next.category) query.set("categorie", next.category);
    if (next.page > 1) query.set("page", String(next.page));
    if (next.pageSize !== DEFAULT_SIZE) query.set("taille", String(next.pageSize));
    const search = query.toString();
    window.history.replaceState(null, "", search ? `?${search}` : window.location.pathname);
  };

  return [filters, update] as const;
}
