/** Value of each template variable for one contract (GET /mail-templates/values); null: none. */
export type MailValues = Record<string, string | null>;

const PLACEHOLDER = /\{\{\s*(\w+)\s*\}\}/g;

/** Replaces each `{{ variable }}` that has a value; the others stay in the text, to fill by hand. */
export const fillTemplate = (text: string, values: MailValues) =>
  text.replace(PLACEHOLDER, (placeholder, name: string) => values[name] ?? placeholder);

/** Names of the `{{ variables }}` in the text, once each, in order. */
export const leftoverVariables = (text: string) => [
  ...new Set(Array.from(text.matchAll(PLACEHOLDER), (match) => match[1])),
];

/**
 * The contract figure a variable comes from: an id of contractFacts (renewal-facts.ts).
 * new_plan and new_price are left out: they come from the proposal, not from the contract.
 */
export const VARIABLE_FACT: Record<string, string> = {
  client_name: "client",
  contact_name: "contact",
  contract_reference: "contract",
  current_plan: "tier",
  current_price: "annualPrice",
  end_date: "endDate",
  time_left: "days",
  equipment_count: "equipment",
  breakdowns_12_months: "breakdowns",
  preventives_done: "preventivesDone",
  preventive_visits: "preventivesDue",
  cost_without_contract: "payPerVisit",
};

/** One contract value found in the email, numbered in order of appearance. */
export interface Mark {
  n: number;
  value: string;
  /** Variables with this value (two can share one, e.g. current and new price). */
  variables: string[];
}

export type Segment = { text: string; mark?: Mark };

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** A value counts only as a whole word: "1" in "1 mois", not in "2026". */
const valuesPattern = (values: string[]) =>
  new RegExp(
    `(?<![\\p{L}\\p{N}])(?:${values
      .toSorted((a, b) => b.length - a.length)
      .map(escapeRegExp)
      .join("|")})(?![\\p{L}\\p{N}])`,
    "gu",
  );

/**
 * The contract values of `variables` that appear in `text`, numbered by first appearance. Only
 * variables read from the contract count (not the sender's name). Without a template to go by,
 * `variables` is every variable: short bare numbers are then left out, a "2" could be anything.
 */
export function findMarks(text: string, values: MailValues, variables: string[] | "all"): Mark[] {
  const byValue = new Map<string, string[]>();
  const names = variables === "all" ? Object.keys(values) : variables;
  for (const name of names.filter((name) => name in VARIABLE_FACT)) {
    const value = values[name]?.trim();
    if (!value || (variables === "all" && /^\d{1,2}$/.test(value))) continue;
    byValue.set(value, [...(byValue.get(value) ?? []), name]);
  }
  if (!byValue.size) return [];

  const order: string[] = [];
  for (const match of text.matchAll(valuesPattern([...byValue.keys()])))
    if (!order.includes(match[0])) order.push(match[0]);
  return order.map((value, i) => ({ n: i + 1, value, variables: byValue.get(value) ?? [] }));
}

/** The text cut around each marked value, to draw the marks. */
export function segments(text: string, marks: Mark[]): Segment[] {
  if (!marks.length) return [{ text }];
  const byValue = new Map(marks.map((mark) => [mark.value, mark]));
  const result: Segment[] = [];
  let last = 0;
  for (const match of text.matchAll(valuesPattern([...byValue.keys()]))) {
    if (match.index > last) result.push({ text: text.slice(last, match.index) });
    result.push({ text: match[0], mark: byValue.get(match[0]) });
    last = match.index + match[0].length;
  }
  if (last < text.length) result.push({ text: text.slice(last) });
  return result;
}
