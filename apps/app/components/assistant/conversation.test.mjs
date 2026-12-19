import assert from "node:assert/strict";
import { test } from "node:test";
import { sourceLabels, toExchanges } from "./conversation.ts";

test("lookups read as what was looked up, each once", () => {
  assert.deepEqual(
    sourceLabels([
      { name: "search", input: { query: "Vasseur" } },
      { name: "get_contract", input: { reference: "CT-LY-1266" } },
      { name: "get_contract", input: { reference: "CT-LY-1266" } },
      { name: "get_dashboard", input: {} },
      { name: "new_tool", input: {} },
    ]),
    ["Recherche « Vasseur »", "Contrat CT-LY-1266", "Tableau de bord", "new_tool"],
  );
});

test("a saved conversation becomes answered exchanges", () => {
  const at = "2026-12-19T10:00:00.000Z";
  const exchanges = toExchanges({
    id: "c1",
    messages: [
      { id: "q1", role: "user", content: "Q1", toolCalls: [], createdAt: at },
      {
        id: "a1",
        role: "assistant",
        content: "A1",
        toolCalls: [{ name: "x", input: {} }],
        createdAt: at,
      },
      { id: "q2", role: "user", content: "Q2", toolCalls: [], createdAt: at },
      { id: "a2", role: "assistant", content: "A2", toolCalls: [], createdAt: at },
    ],
  });
  assert.deepEqual(exchanges[0].answer.saved, { conversationId: "c1", messageId: "a1" });
  assert.deepEqual(
    exchanges.map((e) => [e.id, e.question, e.answer.text, e.answer.toolCalls.length]),
    [
      ["q1", "Q1", "A1", 1],
      ["q2", "Q2", "A2", 0],
    ],
  );
});
