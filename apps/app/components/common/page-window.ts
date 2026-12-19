/**
 * Page numbers to show around the current page: first, last, current ±1, with "…" for gaps.
 * page-window.test.mjs checks it (`node --test components/common/page-window.test.ts`).
 */
export function pageWindow(page: number, pageCount: number): (number | "…")[] {
  const shown = new Set([1, pageCount, page - 1, page, page + 1]);
  const pages = [...shown].filter((n) => n >= 1 && n <= pageCount).sort((a, b) => a - b);
  return pages.flatMap((n, i) => (i > 0 && n - pages[i - 1] > 1 ? ["…" as const, n] : [n]));
}
