import { addDays, weekDays } from "./schedule";

const format = (options: Intl.DateTimeFormatOptions) => {
  const formatter = new Intl.DateTimeFormat("fr-FR", { ...options, timeZone: "UTC" });
  return (date: string) => formatter.format(new Date(`${date}T00:00:00Z`));
};

export const shortWeekday = format({ weekday: "short" });
export const longDay = format({ weekday: "long", day: "numeric", month: "long" });
const monthAndYear = format({ month: "long", year: "numeric" });
const dayAndMonth = format({ day: "numeric", month: "long" });
const fullDate = format({ day: "numeric", month: "long", year: "numeric" });

export const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

export const monthTitle = (date: string) => capitalize(monthAndYear(date));

/** "14 – 20 décembre 2026", "30 novembre – 6 décembre 2026" */
export const weekTitle = (date: string) => {
  const days = weekDays(date);
  const [first, last] = [days[0], days[6]];
  if (first.slice(0, 7) === last.slice(0, 7))
    return `${Number(first.slice(8))} – ${fullDate(last)}`;
  const start = first.slice(0, 4) === last.slice(0, 4) ? dayAndMonth(first) : fullDate(first);
  return `${start} – ${fullDate(last)}`;
};

/** "aujourd'hui", "demain", otherwise "lundi 21 décembre" */
export const relativeDay = (date: string, today: string) => {
  if (date === today) return "aujourd'hui";
  if (date === addDays(today, 1)) return "demain";
  if (date === addDays(today, -1)) return "hier";
  return longDay(date);
};
