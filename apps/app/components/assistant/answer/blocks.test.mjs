import assert from "node:assert/strict";
import { test } from "node:test";
import {
  chartTable,
  parseChart,
  parseContracts,
  parseEmail,
  parseKpis,
  parseTimeline,
  splitFollowUps,
  toCsv,
  toPlainAnswer,
} from "./blocks.ts";

const chart = (changes = {}) =>
  JSON.stringify({
    type: "column",
    title: "Perdus",
    unit: "contrats",
    series: ["Paris", "Lyon"],
    data: [
      ["T1", 12, 8],
      ["T2", 9.5, null],
    ],
    ...changes,
  });

test("a chart keeps its rows, its gaps and a highlight that exists", () => {
  const parsed = parseChart(chart({ highlight: "T2" }));
  assert.deepEqual(parsed.rows[1], { label: "T2", values: [9.5, null] });
  assert.equal(parsed.highlight, "T2");
  assert.equal(parseChart(chart({ highlight: "T9" })).highlight, undefined);
});

test("a chart that would draw something false is refused", () => {
  assert.equal(parseChart('{"type":"column","title":"Cou'), null);
  assert.equal(parseChart(chart({ type: "radar" })), null);
  assert.equal(parseChart(chart({ data: [["T1", 12]] })), null);
  assert.equal(parseChart(chart({ data: [["T1", "12", 8]] })), null);
  assert.equal(parseChart(chart({ type: "share" })), null);
  assert.equal(
    parseChart(
      chart({
        type: "share",
        series: ["A"],
        data: [
          ["a", -1],
          ["b", 4],
        ],
      }),
    ),
    null,
  );
});

test("key figures and timelines: one wrong item refuses the block", () => {
  assert.deepEqual(parseKpis('[{"label":"Perdus","value":223,"tone":"pink"}]'), [
    { label: "Perdus", value: "223", hint: undefined, tone: "neutral" },
  ]);
  assert.equal(parseKpis('[{"label":"Perdus","value":"1"},{"label":"x"}]'), null);
  assert.equal(parseTimeline('[{"date":"2026-11-30"}]'), null);
});

test("contracts are references only, each once", () => {
  assert.deepEqual(parseContracts("CT-IDF-1454\nCT-LY-1266\nCT-IDF-1454\n"), [
    "CT-IDF-1454",
    "CT-LY-1266",
  ]);
  assert.equal(parseContracts("le contrat de Vasseur"), null);
});

test("an email needs a subject and a body, the rest is for the user to fill", () => {
  const id = "3f0c9a52-5d0e-4d35-9a53-0c8d3c1f7a11";
  const headers = `À: a@louha.fr, b@louha.fr\nCc: c@louha.fr\nObjet: Votre contrat : suite\nContrat: CT-LY-1266\nRéponse à: ${id}\nEnvoi: 2026-12-21 09:00`;
  assert.deepEqual(parseEmail(`${headers}\n\nBonjour,\n\nMerci.`), {
    to: ["a@louha.fr", "b@louha.fr"],
    cc: ["c@louha.fr"],
    subject: "Votre contrat : suite",
    body: "Bonjour,\n\nMerci.",
    contract: "CT-LY-1266",
    replyToEmailId: id,
    sendAt: "2026-12-21T09:00",
  });
  const bare = parseEmail("Objet: Votre contrat\nEnvoi: demain\nRéponse à: lui\n\nBonjour");
  assert.deepEqual([bare.to, bare.sendAt, bare.replyToEmailId], [[], undefined, undefined]);
  assert.equal(parseEmail("Bonjour"), null);
});

test("follow-up questions leave the text", () => {
  const { text, followUps } = splitFollowUps("Voilà.\n\n```suites\n- Un ?\nDeux ?\n```\n");
  assert.equal(text, "Voilà.");
  assert.deepEqual(followUps, ["Un ?", "Deux ?"]);
});

test("a copied answer has no JSON left", () => {
  const copied = toPlainAnswer(
    `Voici :\n\n\`\`\`chart\n${chart()}\n\`\`\`\n\n\`\`\`suites\nEt Lyon ?\n\`\`\``,
  );
  assert.match(copied, /- T1 : Paris 12\u00a0contrats, Lyon 8\u00a0contrats/);
  assert.doesNotMatch(copied, /[{}`]|Et Lyon/);
});

test("CSV for a French Excel, without live formulas", () => {
  const csv = toCsv(chartTable(parseChart(chart({ series: ["=1+1", "a;b"] }))));
  assert.equal(csv, ';\'=1+1;"a;b"\r\nT1;12;8\r\nT2;9,5;');
});
