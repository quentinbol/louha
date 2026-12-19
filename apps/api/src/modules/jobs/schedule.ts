import { addDays, parisNow } from "../../common/paris-time";

export type Schedule =
  | { every: number } // minutes
  | { dailyAt: string; days?: number[] }; // "07:00" Paris time; 1 (Monday) to 7, every day if absent

export const WEEKDAYS = [1, 2, 3, 4, 5];
export const EVERY_DAY = [1, 2, 3, 4, 5, 6, 7];

/** The first of these weekdays after `date`. */
export const nextDay = (date: string, days: number[]) => {
  for (let offset = 1; offset < 7; offset += 1) {
    const day = addDays(date, offset);
    if (days.includes(new Date(`${day}T00:00:00Z`).getUTCDay() || 7)) return day;
  }
  return addDays(date, 7);
};

interface LastRun {
  lastRunAt: Date | null;
  activeSince: Date | null;
}

export const isDue = (schedule: Schedule, state: LastRun, now = new Date()) => {
  const last = state.lastRunAt;
  if ("every" in schedule)
    return !last || now.getTime() - last.getTime() >= schedule.every * 60_000;
  const paris = parisNow(now);
  if (schedule.days && !schedule.days.includes(paris.weekday)) return false;
  if (paris.time < schedule.dailyAt) return false;
  if (state.activeSince) {
    // Added or moved today after that time: the first run is the next scheduled day.
    const since = parisNow(state.activeSince);
    if (since.date === paris.date && since.time > schedule.dailyAt) return false;
  }
  if (!last) return true;
  // Started by hand before its time: the run of the day still happens.
  const ran = parisNow(last);
  return ran.date !== paris.date || ran.time < schedule.dailyAt;
};
