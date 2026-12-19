import { cors } from "@elysiajs/cors";
import { openapi } from "@elysiajs/openapi";
import { Elysia } from "elysia";
import { errorHandler } from "./common/errors";
import { env } from "./config/env";
import { brainController } from "./modules/brain/brain.controller";
import { healthController } from "./modules/health/health.controller";
import { resources } from "./modules/resources";

const app = new Elysia()
  .use(cors({ origin: env.CORS_ORIGIN.split(",") }))
  .use(
    openapi({
      path: "/docs",
      documentation: { info: { title: "Louha API", version: "0.1.0" } },
    }),
  )
  .use(errorHandler)
  .get("/", () => ({ name: "louha-api", docs: "/docs" }))
  .use(healthController)
  .use(brainController);

for (const resource of resources) app.use(resource);

export { app };
export type App = typeof app;
