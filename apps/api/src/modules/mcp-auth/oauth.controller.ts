import { Elysia } from "elysia";
import {
  authorizationServerMetadata,
  continueAuthorization,
  protectedResourceMetadata,
  registerClient,
  startAuthorization,
  token,
} from "./oauth.service";

type Form = Record<string, string | undefined>;
const asForm = (body: unknown): Form => (body && typeof body === "object" ? (body as Form) : {});

/** OAuth for the MCP endpoint. All public: these routes are how a client gets a token. */
export const oauthController = new Elysia({ tags: ["mcp-auth"], detail: { hide: true } })
  .get("/.well-known/oauth-protected-resource", () => protectedResourceMetadata())
  .get("/.well-known/oauth-protected-resource/mcp", () => protectedResourceMetadata())
  .get("/.well-known/oauth-authorization-server", () => authorizationServerMetadata())
  .get("/.well-known/openid-configuration", () => authorizationServerMetadata())
  .post("/oauth/register", ({ body }) => registerClient(asForm(body)))
  .get("/oauth/authorize", ({ query }) => startAuthorization(query))
  .post("/oauth/authorize", ({ body }) => continueAuthorization(asForm(body)))
  .post("/oauth/token", ({ body, request }) =>
    token(asForm(body), request.headers.get("authorization")),
  );

/** Routes the auth guard must let through. */
export const OAUTH_PUBLIC_ROUTES = [
  "GET /.well-known/oauth-protected-resource",
  "GET /.well-known/oauth-protected-resource/mcp",
  "GET /.well-known/oauth-authorization-server",
  "GET /.well-known/openid-configuration",
  "POST /oauth/register",
  "GET /oauth/authorize",
  "POST /oauth/authorize",
  "POST /oauth/token",
];
