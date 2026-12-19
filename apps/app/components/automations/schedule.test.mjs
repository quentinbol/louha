import assert from "node:assert/strict";
import { test } from "node:test";
import {
  isDay,
  jobsOn,
  laneLayout,
  monthWeeks,
  nextRunDay,
  parisClock,
  shiftMonth,
  statusOn,
  weekDays,
} from "./schedule.ts";

const job = (change = {}) => ({
  name: "brief",
  schedule: { dailyAt: "07:00", days: [1, 2, 3, 4, 5] },
  running: false,
  schedulerOn: true,
  activeSince: null,
  reportDays: [],
  lastRunAt: "2026-12-16T06:00:10Z", // Wednesday, 07:00 in Paris
  lastStatus: "ok",
  ...change,
});
const friday = new Date("2026-12-18T05:00:00Z"); // 06:00 in Paris

test("weeks start on Monday and months are covered by full weeks", () => {
  assert.deepEqual(
    [weekDays("2026-12-20")[0], weekDays("2026-12-20")[6]],
    ["2026-12-14", "2026-12-20"],
  );
  const weeks = monthWeeks("2026-12-19");
  assert.equal(weeks.length, 5);
  assert.deepEqual([weeks[0][0], weeks[4][6]], ["2026-11-30", "2027-01-03"]);
  assert.equal(monthWeeks("2027-02-10").length, 4);
  assert.equal(shiftMonth("2026-12-31", 1), "2027-01-01");
});

test("days follow Paris time, in winter and in summer", () => {
  assert.deepEqual(parisClock(new Date("2026-12-18T23:30:00Z")), {
    date: "2026-12-19",
    time: "00:30",
  });
  assert.equal(parisClock(new Date("2026-07-01T05:00:00Z")).time, "07:00");
});

test("a day read from the URL must exist", () => {
  assert.equal(isDay("2026-12-19"), true);
  for (const value of [null, "", "2026-02-30", "2026-13-01", "demain"]) {
    assert.equal(isDay(value), false);
  }
});

test("weekday jobs skip the weekend", () => {
  assert.equal(jobsOn([job()], "2026-12-18").length, 1);
  assert.equal(jobsOn([job()], "2026-12-19").length, 0);
});

test("an automation starts when it is added, and keeps the runs it has proof of", () => {
  const added = {
    activeSince: "2026-12-17T09:00:00Z",
    lastRunAt: null,
    schedule: { dailyAt: "07:00" },
  };
  const days = (change) =>
    weekDays("2026-12-18").filter((day) => jobsOn([job({ ...added, ...change })], day).length);
  assert.deepEqual(days(), ["2026-12-18", "2026-12-19", "2026-12-20"]);
  assert.equal(days({ schedule: { dailyAt: "11:00" } })[0], "2026-12-17");
  assert.equal(days({ reportDays: ["2026-12-15"] })[0], "2026-12-15");
});

test("a run's status only says what the last run proves", () => {
  const on = (day, change) => statusOn(job(change), day, friday);
  assert.equal(on("2026-12-15"), "past");
  assert.equal(on("2026-12-15", { reportDays: ["2026-12-15"] }), "success");
  assert.equal(on("2026-12-16"), "success");
  assert.equal(on("2026-12-16", { lastStatus: "error" }), "error");
  assert.equal(on("2026-12-17"), "missed");
  assert.equal(on("2026-12-18"), "planned");
  assert.equal(on("2026-12-18", { running: true }), "running");
  assert.equal(on("2026-12-21", { running: true }), "planned");
  assert.equal(on("2026-12-21", { schedulerOn: false }), "paused");
  assert.equal(on("2026-12-16", { lastRunAt: null, lastStatus: null }), "missed");
});

test("next run", () => {
  assert.equal(nextRunDay(job(), friday), "2026-12-18");
  const later = new Date("2026-12-18T07:00:00Z");
  assert.equal(nextRunDay(job({ lastRunAt: "2026-12-18T06:00:10Z" }), later), "2026-12-21");
  assert.equal(nextRunDay(job({ schedulerOn: false }), friday), null);
});

test("a run started by hand", () => {
  const early = { lastRunAt: "2026-12-18T04:00:00Z", reportDays: ["2026-12-18"] };
  assert.equal(statusOn(job(early), "2026-12-18", friday), "planned");
  assert.equal(nextRunDay(job(early), friday), "2026-12-18");
  const saturday = { lastRunAt: "2026-12-19T04:00:00Z" };
  assert.equal(statusOn(job(saturday), "2026-12-19", new Date("2026-12-19T05:00:00Z")), "success");
});

test("jobs too close to each other sit side by side", () => {
  const at = (dailyAt) => job({ schedule: { dailyAt } });
  const lanes = (...times) =>
    laneLayout(times.map(at), 30).map((placed) => [placed.lane, placed.lanes]);
  assert.deepEqual(lanes("06:30", "07:00"), [
    [0, 1],
    [0, 1],
  ]);
  assert.deepEqual(lanes("06:30", "06:40", "09:00"), [
    [0, 2],
    [1, 2],
    [0, 1],
  ]);
});
