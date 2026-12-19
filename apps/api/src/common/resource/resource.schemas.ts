import { t } from "elysia";

export const DEFAULT_LIMIT = 50;
export const MAX_LIMIT = 500;

export const listQuery = t.Object(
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
      "Any other key filters on a field: status=actif, status=actif,resilie, endDate[lte]=2027-01-01, contractId=null, contractId=!null. Unknown keys return 400.",
  },
);
export type ListQuery = typeof listQuery.static;

export const recordQuery = t.Object({ include: t.Optional(t.String()) });

export const idParams = t.Object({
  id: t.String({ description: "UUID or legacy reference (e.g. CLI-10000)" }),
});

export const recordBody = t.Record(t.String(), t.Any());
