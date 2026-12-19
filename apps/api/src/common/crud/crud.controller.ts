import { Elysia, t } from "elysia";
import type { EntityMetadata, EntityTarget, ObjectLiteral, SelectQueryBuilder } from "typeorm";
import { AppDataSource } from "../../database/data-source";

export interface CrudOptions<T> {
  /** Route prefix, e.g. "/clients" */
  path: string;
  entity: EntityTarget<T>;
  /** Columns searched by `?q=` (case-insensitive, partial match). */
  search?: (keyof T & string)[];
  /** Default sort, e.g. "-createdAt". */
  defaultSort?: string;
}

const DEFAULT_LIMIT = 50;
const MAX_LIMIT = 500;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const OPERATORS = { gte: ">=", lte: "<=", gt: ">", lt: "<", ne: "<>" } as const;
const RESERVED = new Set(["page", "limit", "sort", "include", "q"]);
const READ_ONLY = new Set(["id", "createdAt", "updatedAt"]);

const listQuery = t.Object(
  {
    page: t.Optional(t.Numeric({ minimum: 1, description: "Page number (default 1)" })),
    limit: t.Optional(
      t.Numeric({ minimum: 1, maximum: MAX_LIMIT, description: "Page size (default 50)" }),
    ),
    sort: t.Optional(
      t.String({ description: "Comma-separated fields, '-' for descending: -endDate,name" }),
    ),
    include: t.Optional(
      t.String({ description: "Comma-separated relations to embed: client,contract" }),
    ),
    q: t.Optional(t.String({ description: "Text search" })),
  },
  {
    additionalProperties: true,
    description:
      "Any other key filters on a field: status=actif, status=actif,resilie, endDate[lte]=2027-01-01, contractId=null",
  },
);

const idParams = t.Object({
  id: t.String({ description: "UUID or legacy reference (e.g. CLI-10000)" }),
});
const body = t.Record(t.String(), t.Any());

/** Writable payload: drops unknown keys and read-only fields. */
const toPayload = (meta: EntityMetadata, input: Record<string, unknown>) => {
  const payload: Record<string, unknown> = {};
  for (const column of meta.columns) {
    const key = column.propertyName;
    if (!READ_ONLY.has(key) && key in input) payload[key] = input[key];
  }
  return payload;
};

const applyFilters = <T extends ObjectLiteral>(
  qb: SelectQueryBuilder<T>,
  meta: EntityMetadata,
  query: Record<string, unknown>,
) => {
  let index = 0;
  for (const [rawKey, rawValue] of Object.entries(query)) {
    if (RESERVED.has(rawKey) || rawValue === undefined || rawValue === "") continue;
    const match = rawKey.match(/^(\w+)(?:\[(gte|lte|gt|lt|ne)\])?$/);
    const column = match && meta.findColumnWithPropertyName(match[1]);
    if (!match || !column) continue;

    const field = `"e"."${column.databaseName}"`;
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

/**
 * Generic REST resource for an entity:
 *   GET    /           list (filters, search, sort, pagination, relations)
 *   GET    /:id        one record, by UUID or legacy reference
 *   POST   /           create
 *   PATCH  /:id        partial update
 *   DELETE /:id        delete
 */
export const crudController = <T extends ObjectLiteral>({
  path,
  entity,
  search = [],
  defaultSort = "-createdAt",
}: CrudOptions<T>) => {
  const repository = () => AppDataSource.getRepository(entity);
  const metadata = () => AppDataSource.getMetadata(entity);
  const tag = path.replace(/^\//, "");

  const relationsFrom = (include?: string) => {
    if (!include) return [];
    const allowed = new Set(metadata().relations.map((relation) => relation.propertyName));
    return include
      .split(",")
      .map((name) => name.trim())
      .filter((name) => allowed.has(name));
  };

  const findOne = (id: string, include?: string) => {
    const meta = metadata();
    const qb = repository().createQueryBuilder("e");
    for (const relation of relationsFrom(include)) qb.leftJoinAndSelect(`e.${relation}`, relation);
    if (UUID.test(id)) qb.where(`"e"."id" = :id`, { id });
    else if (meta.findColumnWithPropertyName("reference"))
      qb.where(`"e"."reference" = :id`, { id });
    else return Promise.resolve(null);
    return qb.getOne();
  };

  return new Elysia({ prefix: path, tags: [tag] })
    .get(
      "/",
      async ({ query }) => {
        const meta = metadata();
        const page = Number(query.page ?? 1);
        const limit = Math.min(Number(query.limit ?? DEFAULT_LIMIT), MAX_LIMIT);
        const qb = repository().createQueryBuilder("e");

        for (const relation of relationsFrom(query.include))
          qb.leftJoinAndSelect(`e.${relation}`, relation);
        applyFilters(qb, meta, query);

        if (query.q && search.length > 0) {
          const conditions = search
            .map((property) => meta.findColumnWithPropertyName(property))
            .filter((column) => column !== undefined)
            .map((column) => `"e"."${column.databaseName}"::text ILIKE :q`);
          qb.andWhere(`(${conditions.join(" OR ")})`, { q: `%${query.q}%` });
        }

        for (const field of (query.sort ?? defaultSort).split(",")) {
          const descending = field.startsWith("-");
          const column = meta.findColumnWithPropertyName(field.replace(/^-/, "").trim());
          if (column)
            qb.addOrderBy(`e.${column.propertyName}`, descending ? "DESC" : "ASC", "NULLS LAST");
        }
        qb.addOrderBy("e.id", "ASC"); // stable pagination

        const [data, total] = await qb
          .skip((page - 1) * limit)
          .take(limit)
          .getManyAndCount();
        return { data, meta: { total, page, limit, pages: Math.ceil(total / limit) } };
      },
      { query: listQuery, detail: { summary: `List ${tag}` } },
    )
    .get(
      "/:id",
      async ({ params, query, status }) => {
        const record = await findOne(params.id, query.include);
        return record ? { data: record } : status(404, { error: "Not found" });
      },
      {
        params: idParams,
        query: t.Object({ include: t.Optional(t.String()) }),
        detail: { summary: `Get one ${tag} record` },
      },
    )
    .post(
      "/",
      async ({ body, status }) => {
        const repo = repository();
        const saved = await repo.save(repo.create(toPayload(metadata(), body) as T));
        return status(201, { data: await findOne(saved.id) });
      },
      { body, detail: { summary: `Create a ${tag} record` } },
    )
    .patch(
      "/:id",
      async ({ params, body, status }) => {
        const record = await findOne(params.id);
        if (!record) return status(404, { error: "Not found" });
        const repo = repository();
        await repo.save(repo.merge(record, toPayload(metadata(), body) as T));
        return { data: await findOne(record.id) };
      },
      { params: idParams, body, detail: { summary: `Update a ${tag} record` } },
    )
    .delete(
      "/:id",
      async ({ params, status }) => {
        const record = await findOne(params.id);
        if (!record) return status(404, { error: "Not found" });
        await repository().delete(record.id);
        return status(204, null);
      },
      { params: idParams, detail: { summary: `Delete a ${tag} record` } },
    );
};
