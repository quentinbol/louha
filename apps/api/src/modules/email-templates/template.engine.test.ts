import { expect, test } from "bun:test";
import { checkTemplate, renderTemplate } from "./template.engine";

test("replaces variables with or without spaces, in one pass", () => {
  const values = { client_name: "{{ city }} $& Co", city: "Lyon" };
  expect(renderTemplate("{{client_name}} / {{  city }}", values)).toEqual({
    text: "{{ city }} $& Co / Lyon",
    missing: [],
  });
});

test("keeps and reports variables without a value", () => {
  expect(renderTemplate("Dans {{ time_left }}", { time_left: null })).toEqual({
    text: "Dans {{ time_left }}",
    missing: ["time_left"],
  });
});

test("refuses unknown variables and broken braces", () => {
  const allowed = ["client_name"];
  expect(() => checkTemplate("Bonjour {{ client_name }}", allowed)).not.toThrow();
  expect(() => checkTemplate("Bonjour {{ nom }}", allowed)).toThrow('Unknown variable "nom"');
  for (const text of ["{{ client_name", "client_name }}", "{{ client name }}", "{{}}"]) {
    expect(() => checkTemplate(text, allowed)).toThrow("Invalid variable");
  }
});
