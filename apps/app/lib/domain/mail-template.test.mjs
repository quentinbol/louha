import assert from "node:assert/strict";
import { test } from "node:test";
import { fillTemplate, findMarks, leftoverVariables, segments } from "./mail-template.ts";

const values = {
  client_name: "Boulangerie Martin",
  contact_name: "Boulangerie Martin",
  contract_reference: "CT-IDF-1454",
  equipment_count: "3",
  breakdowns_12_months: "3",
  current_price: "1 160 €",
  new_price: "1 160 €",
  end_date: "30/11/2026",
  time_left: null,
  sender_name: "Anne Durand",
};

test("fills known variables and keeps the others", () => {
  const text = fillTemplate(
    "{{ contract_reference }} fini le {{end_date}}. {{ time_left }} {{ x }}",
    values,
  );
  assert.equal(text, "CT-IDF-1454 fini le 30/11/2026. {{ time_left }} {{ x }}");
  assert.deepEqual(leftoverVariables(text), ["time_left", "x"]);
});

test("numbers the values of the template's variables by first appearance", () => {
  const text =
    "Contrat CT-IDF-1454 : 3 machines, 1 160 € par an jusqu'au 30/11/2026. Encore CT-IDF-1454.";
  const marks = findMarks(text, values, [
    "end_date",
    "equipment_count",
    "current_price",
    "contract_reference",
  ]);
  assert.deepEqual(
    marks.map((m) => [m.n, m.value, m.variables.join(",")]),
    [
      [1, "CT-IDF-1454", "contract_reference"],
      [2, "3", "equipment_count"],
      [3, "1 160 €", "current_price"],
      [4, "30/11/2026", "end_date"],
    ],
  );
});

test("marks only values read from the contract", () => {
  assert.deepEqual(findMarks("Anne Durand", values, ["sender_name"]), []);
  assert.deepEqual(findMarks("Anne Durand", values, "all"), []);
});

test("a value is marked only as a whole word", () => {
  const marks = findMarks("Depuis 2023, 13 visites.", values, ["equipment_count"]);
  assert.deepEqual(marks, []);
});

test("without a template, groups shared values and skips short bare numbers", () => {
  const marks = findMarks("Boulangerie Martin, 3 machines, 1 160 € par an.", values, "all");
  assert.deepEqual(
    marks.map((m) => [m.value, m.variables.join(",")]),
    [
      ["Boulangerie Martin", "client_name,contact_name"],
      ["1 160 €", "current_price"],
    ],
  );
});

test("a proposed price is not marked as a contract figure", () => {
  assert.deepEqual(findMarks("Nouveau prix : 1 160 €.", values, ["new_price"]), []);
});

test("cuts the text around each mark", () => {
  const text = "A 3 et 3.";
  const marks = findMarks(text, values, ["equipment_count"]);
  assert.deepEqual(
    segments(text, marks).map((s) => [s.text, s.mark?.n ?? null]),
    [
      ["A ", null],
      ["3", 1],
      [" et ", null],
      ["3", 1],
      [".", null],
    ],
  );
});
