/** End of a one-year contract term: "2025-05-01" -> "2026-04-30" */
export const endOfTerm = (termStart: string): string => {
  const end = new Date(`${termStart}T00:00:00Z`);
  end.setUTCFullYear(end.getUTCFullYear() + 1);
  end.setUTCDate(end.getUTCDate() - 1);
  return end.toISOString().slice(0, 10);
};
