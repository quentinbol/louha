import assert from "node:assert/strict";
import { test } from "node:test";
import { groupByAge } from "./history-groups.ts";

test("conversations are grouped by calendar day, latest first", () => {
  const now = new Date(2026, 11, 19, 0, 30);
  const at = (id, ...date) => ({ id, lastMessageAt: new Date(2026, ...date).toISOString() });
  const groups = groupByAge(
    [
      at("a", 11, 19, 0, 10),
      at("b", 11, 18, 23, 50),
      at("c", 11, 14, 9),
      at("d", 11, 12, 9),
      at("e", 10, 2, 9),
    ],
    now,
  );
  assert.deepEqual(
    groups.map((group) => [group.label, group.conversations.map((c) => c.id)]),
    [
      ["Aujourd'hui", ["a"]],
      ["Hier", ["b"]],
      ["7 derniers jours", ["c", "d"]],
      ["Plus ancien", ["e"]],
    ],
  );
  assert.deepEqual(groupByAge([], now), []);
});
