import { cors } from "@elysiajs/cors";
import { openapi } from "@elysiajs/openapi";
import { Elysia } from "elysia";
import { errorHandler } from "./common/errors";
import { env } from "./config/env";
import { authController } from "./modules/auth/auth.controller";
import { authGuard } from "./modules/auth/auth.guard";
import { brainController } from "./modules/brain/brain.controller";
import { healthController } from "./modules/health/health.controller";
import { resources } from "./modules/resources";

const app = new Elysia()
  .use(cors({ origin: env.CORS_ORIGIN.split(",") }))
  .use(
    openapi({
      path: "/docs",
      documentation: {
        info: { title: "Louha API", version: "0.1.0" },
        components: {
          securitySchemes: { bearer: { type: "http", scheme: "bearer", bearerFormat: "JWT" } },
        },
        security: [{ bearer: [] }],
      },
    }),
  )
  .use(errorHandler)
  .use(authGuard)
  .get("/", () => ({ name: "louha-api", docs: "/docs" }))
  .use(healthController)
  .use(authController)
  .use(brainController);

for (const resource of resources) app.use(resource);

export { app };
export type App = typeof app;
