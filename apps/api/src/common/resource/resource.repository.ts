import type { EntityMetadata, ObjectLiteral } from "typeorm";
import { AppDataSource } from "../../database/data-source";
import { badRequest } from "../http-error";
import {
  ALIAS,
  applyFilters,
  applyRelations,
  applySearch,
  applySort,
  fieldNames,
} from "./resource.query";
import { DEFAULT_LIMIT, type ListQuery, MAX_LIMIT } from "./resource.schemas";
import type { ResourceOptions } from "./resource.types";

type Input = Record<string, unknown>;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const READ_ONLY = new Set(["id", "createdAt", "updatedAt"]);

/** Writable payload: drops unknown keys and read-only fields. */
const toPayload = (meta: EntityMetadata, input: Input) => {
  const payload: Input = {};
  for (const key of fieldNames(meta)) {
    if (!READ_ONLY.has(key) && key in input) payload[key] = input[key];
  }
  return payload;
};

/** Data access of a resource. Methods taking an id return null when the record is missing. */
export const createResourceRepository = <T extends ObjectLiteral>({
  path,
  entity,
  search = [],
  defaultSort = "-createdAt",
}: ResourceOptions<T>) => {
  // Resolved on each call: the data source is not initialized yet when the routes are declared.
  const repository = () => AppDataSource.getRepository(entity);
  const metadata = () => AppDataSource.getMetadata(entity);

  const list = async (query: ListQuery) => {
    const meta = metadata();
    const page = Number(query.page ?? 1);
    const limit = Math.min(Number(query.limit ?? DEFAULT_LIMIT), MAX_LIMIT);
    const qb = repository().createQueryBuilder(ALIAS);

    applyRelations(qb, meta, query.include);
    applyFilters(qb, meta, query);
    if (query.q) {
      if (search.length === 0) {
        throw badRequest(`Text search (q) is not available on ${path.replace(/^\//, "")}`);
      }
      applySearch(qb, meta, search, query.q);
    }
    applySort(qb, meta, query.sort ?? defaultSort);

    const [data, total] = await qb
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();
    return { data, meta: { total, page, limit, pages: Math.ceil(total / limit) } };
  };

  /** By UUID or legacy reference. */
  const findOne = async (id: string, include?: string) => {
    const meta = metadata();
    const qb = repository().createQueryBuilder(ALIAS);
    applyRelations(qb, meta, include);

    if (UUID.test(id)) qb.where(`"${ALIAS}"."id" = :id`, { id });
    else if (meta.findColumnWithPropertyName("reference"))
      qb.where(`"${ALIAS}"."reference" = :id`, { id });
    else return null;
    return qb.getOne();
  };

  const create = async (input: Input) => {
    const repo = repository();
    const saved = await repo.save(repo.create(toPayload(metadata(), input) as T));
    return findOne(saved.id);
  };

  const update = async (id: string, input: Input) => {
    const record = await findOne(id);
    if (!record) return null;
    const repo = repository();
    await repo.save(repo.merge(record, toPayload(metadata(), input) as T));
    return findOne(record.id);
  };

  const remove = async (id: string) => {
    const record = await findOne(id);
    if (!record) return null;
    await repository().delete(record.id);
    return record;
  };

  return { list, findOne, create, update, remove };
};
