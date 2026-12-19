import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { jwtVerify, SignJWT } from "jose";
import { env } from "../../config/env";

/**
 * Everything the MCP OAuth server hands out is a signed token, so it needs no table:
 * registered clients, authorization codes, access and refresh tokens. The issuer differs from
 * the REST API's ("louha-api"), so an MCP token is refused by the REST API and vice versa.
 */

const ISSUER = env.PUBLIC_API_URL;
export const MCP_RESOURCE = `${env.PUBLIC_API_URL}/mcp`;
export const ACCESS_TTL_SECONDS = 60 * 60;
const REFRESH_TTL_SECONDS = 30 * 24 * 60 * 60;
const CODE_TTL_SECONDS = 5 * 60;

const secret = new TextEncoder().encode(`mcp-oauth:${env.JWT_SECRET}`);

const sign = (claims: Record<string, unknown>, type: string, ttlSeconds?: number) => {
  const jwt = new SignJWT({ ...claims, typ: type })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuer(ISSUER)
    .setIssuedAt();
  if (ttlSeconds) jwt.setExpirationTime(`${ttlSeconds}s`);
  return jwt.sign(secret);
};

const verify = async <T>(token: string, type: string): Promise<(T & { exp?: number }) | null> => {
  try {
    const { payload } = await jwtVerify(token, secret, { issuer: ISSUER, algorithms: ["HS256"] });
    return payload.typ === type ? (payload as T & { exp?: number }) : null;
  } catch {
    return null;
  }
};

// Clients (dynamic registration) -----------------------------------------------------------------

export interface RegisteredClient {
  redirect_uris: string[];
  client_name?: string;
  auth: "none" | "client_secret_post" | "client_secret_basic";
}

export const issueClientId = (client: RegisteredClient) => sign({ ...client }, "client");
export const readClientId = (clientId: string) => verify<RegisteredClient>(clientId, "client");

/** Confidential clients get a secret derived from their id: nothing to store. */
export const clientSecretFor = (clientId: string) =>
  createHmac("sha256", secret).update(clientId).digest("base64url");

export const isValidClientSecret = (clientId: string, given: string) => {
  const expected = Buffer.from(clientSecretFor(clientId));
  const actual = Buffer.from(given);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
};

// Authorization codes (single use) ---------------------------------------------------------------

interface CodeClaims {
  client_id: string;
  redirect_uri: string;
  code_challenge: string;
  email: string;
  scope: string;
  jti: string;
}

export const issueCode = (claims: Omit<CodeClaims, "jti">) =>
  sign({ ...claims, jti: crypto.randomUUID() }, "code", CODE_TTL_SECONDS);

const usedCodes = new Map<string, number>();

/** Valid, unused, and accepted by `check` (client, redirect, PKCE): only then is it used up. */
export const redeemCode = async (code: string, check: (claims: CodeClaims) => boolean) => {
  const claims = await verify<CodeClaims>(code, "code");
  if (!claims || !check(claims)) return null;
  const now = Date.now();
  for (const [jti, expiresAt] of usedCodes) if (expiresAt < now) usedCodes.delete(jti);
  if (usedCodes.has(claims.jti)) return null;
  usedCodes.set(claims.jti, (claims.exp ?? 0) * 1000);
  return claims;
};

export const pkceMatches = (verifier: string, challenge: string) =>
  createHash("sha256").update(verifier).digest("base64url") === challenge;

// Access and refresh tokens ----------------------------------------------------------------------

interface TokenClaims {
  sub: string; // email
  client_id: string;
  scope: string;
}

export const issueTokens = async (claims: TokenClaims) => ({
  access_token: await sign({ ...claims, aud: MCP_RESOURCE }, "access", ACCESS_TTL_SECONDS),
  token_type: "Bearer",
  expires_in: ACCESS_TTL_SECONDS,
  refresh_token: await sign({ ...claims }, "refresh", REFRESH_TTL_SECONDS),
  scope: claims.scope,
});

export const readRefreshToken = (token: string) => verify<TokenClaims>(token, "refresh");

export const readAccessToken = async (token: string) => {
  const claims = await verify<TokenClaims & { aud?: string }>(token, "access");
  return claims && claims.aud === MCP_RESOURCE ? claims : null;
};

export const isAllowedEmail = (email: string) =>
  env.MCP_ALLOWED_EMAILS.includes(email.trim().toLowerCase());
