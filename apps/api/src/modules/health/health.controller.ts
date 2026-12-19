import { Elysia } from "elysia";
import { AppDataSource } from "../../database/data-source";

export const healthController = new Elysia({ prefix: "/health" }).get("/", async ({ status }) => {
  try {
    await AppDataSource.query("SELECT 1");
    return { status: "ok", database: "up" };
  } catch {
    return status(503, { status: "error", database: "down" });
  }
});
