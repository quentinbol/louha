import type { EntityMetadata, ObjectLiteral, SelectQueryBuilder } from "typeorm";
import { badRequest } from "../http-error";

/** Alias of the main entity in every resource query. */
export const ALIAS = "e";

const OPERATORS = { gte: ">=", lte: "<=", gt: ">", lt: "<", ne: "<>" } as const;
/** Query keys that are not field filters. */
const RESERVED = new Set(["page", "limit", "sort", "include", "q"]);

export const fieldNames = (meta: EntityMetadata) =>
  meta.columns.map((column) => column.propertyName);

/** `?include=client,contract` */
export const applyRelations = <T extends ObjectLiteral>(
  qb: SelectQueryBuilder<T>,
  meta: EntityMetadata,
  include?: string,
) => {
  if (!include) return;
  const allowed = meta.relations.map((relation) => relation.propertyName);
  const names = include.split(",").map((name) => name.trim());
  const unknown = names.filter((name) => !allowed.includes(name));
  if (unknown.length > 0) throw badRequest(`Unknown relation "${unknown.join(", ")}"`, { allowed });

  for (const name of names) qb.leftJoinAndSelect(`${ALIAS}.${name}`, name);
};

/** `?status=actif,resilie&endDate[lte]=2027-01-01&contractId=!null` */
export const applyFilters = <T extends ObjectLiteral>(
  qb: SelectQueryBuilder<T>,
  meta: EntityMetadata,
  query: Record<string, unknown>,
) => {
  let index = 0;
  for (const [rawKey, rawValue] of Object.entries(query)) {
    if (RESERVED.has(rawKey) || rawValue === undefined) continue;
    const match = rawKey.match(/^(\w+)(?:\[(gte|lte|gt|lt|ne)\])?$/);
    const column = match && meta.findColumnWithPropertyName(match[1]);
    if (!match || !column) {
      throw badRequest(`Unknown filter "${rawKey}"`, { allowed: fieldNames(meta) });
    }

    const field = `"${ALIAS}"."${column.databaseName}"`;
    const param = `p${index++}`;
    const value = Array.isArray(rawValue) ? rawValue.join(",") : String(rawValue);
    const operator = match[2] as keyof typeof OPERATORS | undefined;

    if (operator) qb.andWhere(`${field} ${OPERATORS[operator]} :${param}`, { [param]: value });
    else if (value === "null") qb.andWhere(`${field} IS NULL`);
    else if (value === "!null") qb.andWhere(`${field} IS NOT NULL`);
    else if (value.includes(","))
      qb.andWhere(`${field} IN (:...${param})`, { [param]: value.split(",") });
    else qb.andWhere(`${field} = :${param}`, { [param]: value });
  }
};

/** `?q=text`, matched against the searchable fields of the resource. */
export const applySearch = <T extends ObjectLiteral>(
  qb: SelectQueryBuilder<T>,
  meta: EntityMetadata,
  fields: string[],
  text: string,
) => {
  const conditions = fields
    .map((field) => meta.findColumnWithPropertyName(field))
    .filter((column) => column !== undefined)
    .map((column) => `"${ALIAS}"."${column.databaseName}"::text ILIKE :q`);
  qb.andWhere(`(${conditions.join(" OR ")})`, { q: `%${text}%` });
};

/** `?sort=-endDate,name` */
export const applySort = <T extends ObjectLiteral>(
  qb: SelectQueryBuilder<T>,
  meta: EntityMetadata,
  sort: string,
) => {
  for (const part of sort.split(",")) {
    const field = part.trim();
    const name = field.replace(/^-/, "");
    const column = meta.findColumnWithPropertyName(name);
    if (!column) throw badRequest(`Unknown sort field "${name}"`, { allowed: fieldNames(meta) });
    qb.addOrderBy(
      `${ALIAS}.${column.propertyName}`,
      field.startsWith("-") ? "DESC" : "ASC",
      "NULLS LAST",
    );
  }
  qb.addOrderBy(`${ALIAS}.id`, "ASC"); // stable pagination
};
