import type { EntityTarget } from "typeorm";

export interface ResourceOptions<T> {
  /** Route prefix, e.g. "/clients" */
  path: string;
  entity: EntityTarget<T>;
  /** Columns searched by `?q=` (case-insensitive, partial match). */
  search?: (keyof T & string)[];
  /** Default sort, e.g. "-createdAt". */
  defaultSort?: string;
  /** false = GET routes only. */
  writable?: boolean;
}
