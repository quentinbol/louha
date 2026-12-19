import { Elysia } from "elysia";
import { isProduction } from "../../config/env";
import { authenticate } from "./auth.service";

/** The only routes reachable without a token. Anything not listed here is protected. */
const PUBLIC_ROUTES = new Set([
  "GET /health",
  "POST /auth/signup",
  "POST /auth/login",
  // Called by Resend, which cannot hold a user token: the handler verifies Resend's signature.
  "POST /webhooks/resend",
  // A browser cannot send a bearer token when opening the docs page.
  ...(isProduction ? [] : ["GET /docs", "GET /docs/json"]),
]);

/**
 * Requires a valid JWT. Runs before routing, so it covers every route of the app whatever the
 * registration order, including unknown paths.
 */
export const authGuard = new Elysia({ name: "auth-guard" }).onRequest(async ({ request }) => {
  if (request.method === "OPTIONS") return; // CORS preflight never carries credentials
  if (PUBLIC_ROUTES.has(`${request.method} ${new URL(request.url).pathname}`)) return;
  await authenticate(request);
});
