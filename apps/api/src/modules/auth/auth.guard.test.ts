import { expect, test } from "bun:test";
import { SignJWT } from "jose";

// No database needed: every request below is rejected before reaching a handler.
process.env.DATABASE_URL ??= "postgres://unused";
process.env.JWT_SECRET = "test-secret-test-secret-test-secret";
process.env.RESEND_API_KEY = "re_test";
process.env.RESEND_WEBHOOK_SECRET = `whsec_${btoa("test-webhook-secret")}`;
const { app } = await import("../../app");

const PUBLIC = [
  "GET /health",
  "POST /auth/login",
  "POST /webhooks/resend",
  // MCP sign-in (OAuth): /mcp itself stays protected, by its own tokens.
  "GET /.well-known/oauth-protected-resource",
  "GET /.well-known/oauth-protected-resource/mcp",
  "GET /.well-known/oauth-authorization-server",
  "GET /.well-known/openid-configuration",
  "POST /oauth/register",
  "GET /oauth/authorize",
  "POST /oauth/authorize",
  "POST /oauth/token",
  "POST /auth/forgot-password",
  "POST /auth/forgot-password/verify",
  "POST /auth/reset-password",
  "GET /docs",
  "GET /docs/json",
];

const sign = (secret: string, expiresAt: number) =>
  new SignJWT({ version: 0 })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuer("louha-api")
    .setSubject(crypto.randomUUID())
    .setExpirationTime(expiresAt)
    .sign(new TextEncoder().encode(secret));

const getMe = (authorization: string) =>
  app.handle(new Request("http://localhost/auth/me", { headers: { authorization } }));

const now = Math.floor(Date.now() / 1000);

test("every route except the public ones requires a token", async () => {
  const routes = app.routes
    .filter(({ method }) => method !== "OPTIONS")
    .map(({ method, path }) => ({ method, path: path.replace(/(.)\/$/, "$1") }))
    .filter(({ method, path }) => !PUBLIC.includes(`${method} ${path}`));
  expect(routes.length).toBeGreaterThan(50);

  for (const { method, path } of routes) {
    const response = await app.handle(
      new Request(`http://localhost${path.replace(/:\w+/g, "x")}`, {
        method: method === "ALL" ? "POST" : method,
      }),
    );
    expect(`${method} ${path} ${response.status}`).toBe(`${method} ${path} 401`);
  }
});

test("unknown paths are rejected too", async () => {
  expect((await app.handle(new Request("http://localhost/nope"))).status).toBe(401);
});

test("forged, expired and unsigned tokens are rejected", async () => {
  const forged = await sign("another-secret-another-secret-another", now + 60);
  const expired = await sign(process.env.JWT_SECRET as string, now - 60);
  const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const unsigned = `${encode({ alg: "none" })}.${encode({ iss: "louha-api", sub: "x", exp: now + 60 })}.`;

  for (const token of [forged, expired, unsigned, "garbage"]) {
    expect((await getMe(`Bearer ${token}`)).status).toBe(401);
  }
  expect((await getMe("Basic abc")).status).toBe(401);
});

test("the public Resend webhook rejects unsigned calls", async () => {
  const response = await app.handle(
    new Request("http://localhost/webhooks/resend", { method: "POST", body: "{}" }),
  );
  expect(response.status).toBe(401);
  expect(await response.json()).toEqual({ error: "Invalid webhook signature" });
});
