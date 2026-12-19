const euro = new Intl.NumberFormat("fr-FR", {
  style: "currency",
  currency: "EUR",
  maximumFractionDigits: 0,
});
const day = new Intl.DateTimeFormat("fr-FR", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});
const weekday = new Intl.DateTimeFormat("fr-FR", {
  weekday: "short",
  day: "numeric",
  timeZone: "UTC",
});

/** Dates from the API are plain "YYYY-MM-DD" or ISO timestamps; read them as UTC to avoid day shifts. */
const toDate = (iso: string) => new Date(iso.length === 10 ? `${iso}T00:00:00Z` : iso);

export const formatEuro = (amount: number) => euro.format(amount);
export const formatDate = (iso: string | null) => (iso ? day.format(toDate(iso)) : "—");
export const formatWeekday = (iso: string) => weekday.format(toDate(iso));

export const daysBetween = (from: string, to: string) =>
  Math.round((toDate(to).getTime() - toDate(from).getTime()) / 86_400_000);
