import assert from "node:assert/strict";
import { test } from "node:test";
import { ago } from "./ago.ts";
import { previewOf } from "./preview.ts";

test("a preview reads as plain text", () => {
  assert.equal(
    previewOf("## Aujourd'hui\n\n- **3 tâches** en retard\n- [CT-LY-1266](/x) expire\n"),
    "Aujourd'hui 3 tâches en retard CT-LY-1266 expire",
  );
  assert.equal(
    previewOf("Deux contrats.\n\n| A | B |\n|---|---|\n| 1 | 2 |\n\nFin"),
    "Deux contrats. Fin",
  );
  assert.equal(previewOf("> [!WARNING]\n> 2 `contrats` à sauver"), "2 contrats à sauver");
});

test("the age of a notification", () => {
  const now = Date.parse("2026-12-19T12:00:00Z");
  assert.equal(ago("2026-12-19T11:59:40Z", now), "à l'instant");
  assert.match(ago("2026-12-19T11:55:00Z", now), /5/);
  assert.equal(ago("2026-12-18T11:00:00Z", now), "hier");
});
