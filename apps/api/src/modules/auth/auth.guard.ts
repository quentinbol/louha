import { Elysia } from "elysia";
import { isProduction } from "../../config/env";
import { guardMcp } from "../mcp-auth/mcp.guard";
import { OAUTH_PUBLIC_ROUTES } from "../mcp-auth/oauth.controller";
import { authenticate } from "./auth.service";

/** The only routes reachable without a token. Anything not listed here is protected. */
const PUBLIC_ROUTES = new Set([
  "GET /health",
  "POST /auth/signup",
  "POST /auth/login",
  // Called by Resend, which cannot hold a user token: the handler verifies Resend's signature.
  "POST /webhooks/resend",
  // MCP sign-in (OAuth): discovery, registration, authorization and token endpoints.
  ...OAUTH_PUBLIC_ROUTES,
  // A browser cannot send a bearer token when opening the docs page.
  ...(isProduction ? [] : ["GET /docs", "GET /docs/json"]),
]);

/**
 * Requires a valid JWT. Runs before routing, so it covers every route of the app whatever the
 * registration order, including unknown paths.
 */
export const authGuard = new Elysia({ name: "auth-guard" }).onRequest(async ({ request }) => {
  if (request.method === "OPTIONS") return; // CORS preflight never carries credentials
  const path = new URL(request.url).pathname;
  if (PUBLIC_ROUTES.has(`${request.method} ${path}`)) return;
  // The MCP endpoint has its own OAuth tokens (Claude, ChatGPT…), not the app's JWT.
  if (path === "/mcp") return (await guardMcp(request)) ?? undefined;
  await authenticate(request);
});
