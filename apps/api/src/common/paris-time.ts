/**
 * The company works on Paris time, while the process runs in UTC and stores French local times as
 * naive timestamps. These helpers read the Paris wall clock and turn it into such a timestamp.
 */

const parts = (date: Date) => {
  const values = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/Paris",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      weekday: "short",
      hourCycle: "h23",
    })
      .formatToParts(date)
      .map((part) => [part.type, part.value]),
  );
  return values as Record<string, string>;
};

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/** Paris wall clock now: date "2026-12-19", time "07:00", weekday 1 (Monday) to 7. */
export const parisNow = (now = new Date()) => {
  const p = parts(now);
  return {
    date: `${p.year}-${p.month}-${p.day}`,
    time: `${p.hour}:${p.minute}`,
    weekday: WEEKDAYS.indexOf(p.weekday) + 1,
  };
};

/**
 * "2026-12-19" + "09:00" -> that Paris wall time for a `timestamp` column, as a raw SQL literal.
 * Not a JS Date: the driver would shift it by the process's time zone (Paris on a Mac, UTC in Docker).
 */
export const parisTimestamp = (date: string, time = "00:00") => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) {
    throw new Error(`Invalid date or time: ${date} ${time}`);
  }
  return () => `'${date} ${time}:00'::timestamp`;
};

/** "2026-12-19" + n days */
export const addDays = (date: string, days: number) =>
  new Date(Date.parse(`${date}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
