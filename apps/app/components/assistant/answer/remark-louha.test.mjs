import assert from "node:assert/strict";
import { test } from "node:test";
import { remarkLouha } from "./remark-louha.ts";

const text = (value) => ({ type: "text", value });
const run = (node) => {
  const tree = { type: "root", children: [node] };
  remarkLouha()(tree);
  return tree.children[0];
};

test("references link to their page, in text and alone in code", () => {
  const { children } = run({
    type: "paragraph",
    children: [
      text("Voir CT-LY-1266 et 411LY1350."),
      { type: "inlineCode", value: "CLI-16765" },
      { type: "inlineCode", value: "id = CLI-16765" },
    ],
  });
  assert.deepEqual(
    children.filter((child) => child.type === "link").map((link) => link.url),
    ["/echeances?contrat=CT-LY-1266", "/clients/411LY1350", "/clients/CLI-16765"],
  );
  assert.equal(children.at(-1).type, "inlineCode");
});

test("a reference inside a link stays as written", () => {
  const link = { type: "link", url: "/x", children: [text("CT-LY-1266")] };
  assert.deepEqual(run({ type: "paragraph", children: [link] }).children[0].children, [
    text("CT-LY-1266"),
  ]);
});

test("columns of figures go right, the others keep their side", () => {
  const row = (...cells) => ({
    type: "tableRow",
    children: cells.map((cell) => ({ type: "tableCell", children: [text(cell)] })),
  });
  const table = run({
    type: "table",
    align: [null, null, "center"],
    children: [row("Client", "Prix", "Ville"), row("A", "1 160 €", "Lyon"), row("B", "—", "Paris")],
  });
  assert.deepEqual(table.align, [null, "right", "center"]);
});

test("an alert becomes a callout, a plain quote does not", () => {
  const quote = (value) => ({
    type: "blockquote",
    children: [{ type: "paragraph", children: [text(value)] }],
  });
  const alert = run(quote("[!WARNING]\nDélai dépassé"));
  assert.equal(alert.data.hProperties.dataCallout, "warning");
  assert.equal(alert.children[0].children[0].value, "Délai dépassé");
  assert.equal(run(quote("Bonjour")).data, undefined);
});
