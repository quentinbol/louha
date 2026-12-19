import assert from "node:assert/strict";
import { test } from "node:test";
import { currentQuarter, lastMonths, quarterLabel, renewalsByWeek } from "./analytics.ts";

test("quarters read as the team says them", () => {
  assert.equal(quarterLabel("2025-T3"), "T3 2025");
  assert.equal(quarterLabel("2025-T3", true), "T3 25");
  assert.equal(currentQuarter("2026-12-01"), "2026-T4");
  assert.equal(currentQuarter("2026-03-31"), "2026-T1");
});

test("the twelve full months before today, across the new year", () => {
  const months = lastMonths("2026-12-01", 12);
  assert.equal(months.length, 12);
  assert.deepEqual(months[0], { from: "2025-12-01", to: "2026-01-01" });
  assert.deepEqual(months[11], { from: "2026-11-01", to: "2026-12-01" });
});

test("end dates fall in their week, past ones in their own first bar", () => {
  const weeks = renewalsByWeek(
    [
      { endDate: "2026-11-30", risk: "critique" },
      { endDate: "2026-12-01", risk: "eleve" },
      { endDate: "2026-12-07", risk: "moyen" },
      { endDate: "2026-12-08", risk: "moyen" },
      { endDate: "2027-06-01", risk: "faible" },
    ],
    "2026-12-01",
    2,
  );
  assert.deepEqual(
    weeks.map(({ label, critique, eleve, moyen, faible }) => [
      label,
      critique,
      eleve,
      moyen,
      faible,
    ]),
    [
      ["Échus", 1, 0, 0, 0],
      ["1 déc.", 0, 1, 1, 0],
      ["8 déc.", 0, 0, 1, 0],
    ],
  );
});

test("no past contract, no empty first bar", () => {
  const weeks = renewalsByWeek([{ endDate: "2026-12-02", risk: "moyen" }], "2026-12-01", 1);
  assert.deepEqual(
    weeks.map((week) => week.label),
    ["1 déc."],
  );
});
