import { cors } from "@elysiajs/cors";
import { openapi } from "@elysiajs/openapi";
import { Elysia } from "elysia";
import { errorHandler } from "./common/errors";
import { env } from "./config/env";
import { aiController } from "./modules/ai/ai.controller";
import { conversationEmailsController } from "./modules/ai/conversation-emails.controller";
import { conversationsController } from "./modules/ai/conversations.controller";
import { authController } from "./modules/auth/auth.controller";
import { authGuard } from "./modules/auth/auth.guard";
import { brainController } from "./modules/brain/brain.controller";
import { emailTemplatesController } from "./modules/email-templates/email-templates.controller";
import { mailTemplatesController } from "./modules/email-templates/mail-templates.controller";
import { healthController } from "./modules/health/health.controller";
import { inboundController } from "./modules/inbound/inbound.controller";
import { jobsController } from "./modules/jobs";
import { mcpController } from "./modules/mcp/mcp.controller";
import { oauthController } from "./modules/mcp-auth/oauth.controller";
import { outboundController } from "./modules/outbound/outbound.controller";
import { resources } from "./modules/resources";
import { usersController } from "./modules/users/users.controller";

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
  .get("/", () => ({ name: "louha-api", docs: "/docs", mcp: "/mcp" }))
  .use(healthController)
  .use(authController)
  .use(usersController)
  .use(brainController)
  .use(aiController)
  .use(conversationsController)
  .use(conversationEmailsController)
  .use(oauthController)
  .use(mcpController)
  .use(inboundController)
  .use(jobsController)
  .use(outboundController)
  .use(emailTemplatesController)
  .use(mailTemplatesController);

for (const resource of resources) app.use(resource);

export { app };
export type App = typeof app;
