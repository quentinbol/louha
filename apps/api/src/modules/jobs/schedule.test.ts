import { expect, test } from "bun:test";
import { isDue, nextDay, WEEKDAYS } from "./schedule";

const saturday = new Date("2026-12-19T09:00:00Z"); // 10:00 in Paris
const friday = new Date("2026-12-18T09:00:00Z");
const never = { lastRunAt: null, activeSince: null };

test("a daily job runs once its Paris time has passed, once a day", () => {
  expect(isDue({ dailyAt: "10:00" }, never, saturday)).toBe(true);
  expect(isDue({ dailyAt: "10:01" }, never, saturday)).toBe(false);
  const ranToday = { ...never, lastRunAt: new Date("2026-12-19T06:00:00Z") };
  expect(isDue({ dailyAt: "07:00" }, ranToday, saturday)).toBe(false);
});

test("a run started by hand does not replace the one planned later that day", () => {
  const early = { ...never, lastRunAt: new Date("2026-12-19T06:00:00Z") }; // 07:00
  expect(isDue({ dailyAt: "09:00" }, early, saturday)).toBe(true);
  expect(isDue({ dailyAt: "11:00" }, early, saturday)).toBe(false);
});

test("only the chosen days", () => {
  expect(isDue({ dailyAt: "07:00", days: WEEKDAYS }, never, friday)).toBe(true);
  expect(isDue({ dailyAt: "07:00", days: WEEKDAYS }, never, saturday)).toBe(false);
  expect(isDue({ dailyAt: "07:00", days: [6] }, never, saturday)).toBe(true);
});

test("a job added after its time waits for the next day", () => {
  const addedToday = { ...never, activeSince: new Date("2026-12-19T08:30:00Z") }; // 09:30
  expect(isDue({ dailyAt: "07:00" }, addedToday, saturday)).toBe(false);
  expect(isDue({ dailyAt: "09:45" }, addedToday, saturday)).toBe(true);
  expect(isDue({ dailyAt: "07:00" }, addedToday, new Date("2026-12-20T06:30:00Z"))).toBe(true);
});

test("a job that repeats", () => {
  const ran = { ...never, lastRunAt: new Date(saturday.getTime() - 5 * 60_000) };
  expect(isDue({ every: 5 }, ran, saturday)).toBe(true);
  expect(isDue({ every: 6 }, ran, saturday)).toBe(false);
});

test("next day of a schedule", () => {
  expect(nextDay("2026-12-18", WEEKDAYS)).toBe("2026-12-21"); // Friday to Monday
  expect(nextDay("2026-12-21", WEEKDAYS)).toBe("2026-12-22");
  expect(nextDay("2026-12-18", [5])).toBe("2026-12-25");
});
