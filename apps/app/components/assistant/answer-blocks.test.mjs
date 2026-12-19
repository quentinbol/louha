import assert from "node:assert/strict";
import { test } from "node:test";
import { parseInline, toBlocks } from "./answer-blocks.ts";

test("bold runs", () => {
  assert.deepEqual(parseInline("Prix **1 160 €** par an"), [
    { text: "Prix ", bold: false },
    { text: "1 160 €", bold: true },
    { text: " par an", bold: false },
  ]);
});

test("paragraphs, lists and headings", () => {
  const blocks = toBlocks("## Titre\nVoici :\n- un\n- deux\n\n1. premier\n2. second\n\nFin.");
  assert.deepEqual(
    blocks.map((block) => block.kind),
    ["heading", "paragraph", "list", "list", "paragraph"],
  );
  assert.equal(blocks[2].ordered, false);
  assert.equal(blocks[2].items.length, 2);
  assert.equal(blocks[3].ordered, true);
});

test("lines of one paragraph stay together", () => {
  const [block] = toBlocks("Bonjour,\nmerci.");
  assert.equal(block.kind, "paragraph");
  assert.equal(block.lines.length, 2);
});
