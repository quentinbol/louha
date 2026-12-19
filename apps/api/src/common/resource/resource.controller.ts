import { Elysia } from "elysia";
import type { ObjectLiteral } from "typeorm";
import { notFound } from "../http-error";
import { createResourceRepository } from "./resource.repository";
import { idParams, listQuery, recordBody, recordQuery } from "./resource.schemas";
import type { ResourceOptions } from "./resource.types";

const orNotFound = <R>(record: R | null): R => {
  if (record === null) throw notFound();
  return record;
};

/**
 * Generic REST resource for an entity:
 *   GET    /           list (filters, search, sort, pagination, relations)
 *   GET    /:id        one record, by UUID or legacy reference
 *   POST   /           create          (writable only)
 *   PATCH  /:id        partial update  (writable only)
 *   DELETE /:id        delete          (writable only)
 */
export const createResourceController = <T extends ObjectLiteral>(options: ResourceOptions<T>) => {
  const { path, writable = true } = options;
  const tag = path.replace(/^\//, "");
  const records = createResourceRepository(options);

  const routes = new Elysia({ prefix: path, tags: [tag] })
    .get("/", ({ query }) => records.list(query), {
      query: listQuery,
      detail: { summary: `List ${tag}` },
    })
    .get(
      "/:id",
      async ({ params, query }) => ({
        data: orNotFound(await records.findOne(params.id, query.include)),
      }),
      {
        params: idParams,
        query: recordQuery,
        detail: { summary: `Get one ${tag} record` },
      },
    );

  if (!writable) return routes;

  return routes
    .post("/", async ({ body, status }) => status(201, { data: await records.create(body) }), {
      body: recordBody,
      detail: { summary: `Create a ${tag} record` },
    })
    .patch(
      "/:id",
      async ({ params, body }) => ({
        data: orNotFound(await records.update(params.id, body)),
      }),
      {
        params: idParams,
        body: recordBody,
        detail: { summary: `Update a ${tag} record` },
      },
    )
    .delete(
      "/:id",
      async ({ params, status }) => {
        orNotFound(await records.remove(params.id));
        return status(204, null);
      },
      { params: idParams, detail: { summary: `Delete a ${tag} record` } },
    );
};
