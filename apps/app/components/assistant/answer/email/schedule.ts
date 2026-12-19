/** Dates of scheduled emails: Paris wall time, "2026-12-21T09:00", whatever the browser's zone. */

const paris = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Europe/Paris",
  dateStyle: "short",
  timeStyle: "short",
});
const day = new Intl.DateTimeFormat("fr-FR", {
  weekday: "short",
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});

export const parisNow = (now = new Date()) => paris.format(now).replace(" ", "T");

/** Wall times compare as text. */
export const isFuture = (when: string, now = new Date()) =>
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(when) && when > parisNow(now);

/** "lun. 21 déc. à 09:00" */
export const formatWhen = (when: string) =>
  `${day.format(new Date(`${when.slice(0, 10)}T00:00:00Z`))} à ${when.slice(11, 16)}`;

const addDays = (date: string, days: number) =>
  new Date(Date.parse(`${date}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);

/** The usual moments: this afternoon, tomorrow morning, Monday morning. */
export function schedulePresets(now = new Date()) {
  const current = parisNow(now);
  const today = current.slice(0, 10);
  const weekday = new Date(`${today}T00:00:00Z`).getUTCDay(); // 0 = Sunday
  const toMonday = (8 - weekday) % 7 || 7;
  return [
    ...(current < `${today}T13:00` ? [{ label: "Cet après-midi", when: `${today}T14:00` }] : []),
    { label: "Demain matin", when: `${addDays(today, 1)}T09:00` },
    ...(toMonday > 1 ? [{ label: "Lundi matin", when: `${addDays(today, toMonday)}T09:00` }] : []),
  ];
}
