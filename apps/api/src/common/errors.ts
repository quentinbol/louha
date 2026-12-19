import { Elysia } from "elysia";
import { EntityNotFoundError, QueryFailedError } from "typeorm";
import { HttpError } from "./http-error";

const POSTGRES_ERRORS: Record<string, { status: number; message: string }> = {
  "22P02": { status: 400, message: "Invalid value" },
  "22007": { status: 400, message: "Invalid date" },
  "23502": { status: 400, message: "Missing required field" },
  "23503": { status: 409, message: "Referenced record does not exist or is still in use" },
  "23505": { status: 409, message: "Duplicate value" },
};

/** Maps database errors to clean HTTP responses. */
export const errorHandler = new Elysia({ name: "error-handler" }).onError(
  { as: "global" },
  ({ error, code, status }) => {
    if (error instanceof HttpError) {
      return status(error.status, {
        error: error.message,
        ...(error.detail ? { detail: error.detail } : {}),
      });
    }
    if (error instanceof EntityNotFoundError) return status(404, { error: "Not found" });

    if (error instanceof QueryFailedError) {
      const driverError = error.driverError as { code?: string; detail?: string; column?: string };
      const known = driverError.code ? POSTGRES_ERRORS[driverError.code] : undefined;
      if (known) {
        return status(known.status, {
          error: known.message,
          detail: driverError.detail ?? driverError.column ?? error.message,
        });
      }
    }

    if (code === "NOT_FOUND") return status(404, { error: "Route not found" });
    if (code === "VALIDATION" || code === "PARSE") return;

    console.error(error);
    return status(500, { error: "Internal server error" });
  },
);
