import { badRequest } from "../../common/http-error";

const VARIABLE = /\{\{\s*(\w+)\s*\}\}/g;

/** null = this variable has no value for the given contract. */
export type TemplateValues = Record<string, string | null>;

/** Throws a 400 on unknown variables and unbalanced braces, so mistakes show up when saving. */
export const checkTemplate = (text: string, allowed: string[]) => {
  const unknown = [...text.matchAll(VARIABLE)]
    .map((match) => match[1])
    .filter((name) => !allowed.includes(name));
  if (unknown.length > 0) {
    throw badRequest(`Unknown variable "${[...new Set(unknown)].join(", ")}"`, { allowed });
  }
  if (/\{\{|\}\}/.test(text.replace(VARIABLE, ""))) {
    throw badRequest("Invalid variable: write it as {{ client_name }}");
  }
};

/** Replaces the variables. Those without a value stay visible and are listed in `missing`. */
export const renderTemplate = (text: string, values: TemplateValues) => {
  const missing = new Set<string>();
  const rendered = text.replace(VARIABLE, (placeholder, name: string) => {
    const value = values[name] ?? null;
    if (value === null) missing.add(name);
    return value ?? placeholder;
  });
  return { text: rendered, missing: [...missing] };
};
