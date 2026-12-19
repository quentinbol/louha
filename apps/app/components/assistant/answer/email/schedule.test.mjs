import assert from "node:assert/strict";
import { test } from "node:test";
import { formatWhen, isFuture, schedulePresets } from "./schedule.ts";

const at = (iso) => schedulePresets(new Date(iso)).map(({ when }) => when);

test("presets follow the Paris clock", () => {
  // Saturday 19 December, 10:30 in Paris
  assert.deepEqual(at("2026-12-19T09:30:00Z"), [
    "2026-12-19T14:00",
    "2026-12-20T09:00",
    "2026-12-21T09:00",
  ]);
  // 23:30 UTC is already Sunday in Paris: tomorrow is Monday, once
  assert.deepEqual(at("2026-12-19T23:30:00Z"), ["2026-12-20T14:00", "2026-12-21T09:00"]);
  // Monday afternoon: the next Monday
  assert.deepEqual(at("2026-12-21T15:00:00Z"), ["2026-12-22T09:00", "2026-12-28T09:00"]);
});

test("only a later Paris time is in the future", () => {
  const now = new Date("2026-12-19T15:30:00Z");
  assert.equal(isFuture("2026-12-19T16:30", now), false);
  assert.equal(isFuture("2026-12-19T16:31", now), true);
  assert.equal(isFuture("", now), false);
});

test("a date reads as in France", () => {
  assert.equal(formatWhen("2026-12-21T09:00"), "lun. 21 déc. à 09:00");
});
