import { cors } from "@elysiajs/cors";
import { Elysia } from "elysia";
import { env } from "./config/env";
import { healthController } from "./modules/health/health.controller";

export const app = new Elysia()
  .use(cors({ origin: env.CORS_ORIGIN }))
  .get("/", () => ({ name: "louha-api" }))
  .use(healthController);

export type App = typeof app;
