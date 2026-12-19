import { createHash, randomInt, timingSafeEqual } from "node:crypto";
import { env } from "../../config/env";
import { resend } from "../inbound/inbound.service";
import { codePage, emailPage, errorPage } from "./oauth.pages";
import {
  clientSecretFor,
  isAllowedEmail,
  issueClientId,
  issueCode,
  issueTokens,
  isValidClientSecret,
  MCP_RESOURCE,
  pkceMatches,
  type RegisteredClient,
  readClientId,
  readRefreshToken,
  redeemCode,
} from "./oauth.tokens";

/**
 * OAuth 2.1 authorization server for the MCP endpoint (MCP authorization spec): metadata,
 * dynamic client registration, authorization code + PKCE (S256), refresh tokens. Users sign in
 * with a one-time code sent by email, and only MCP_ALLOWED_EMAILS can.
 */

const SCOPE = "mcp";
const ISSUER = env.PUBLIC_API_URL;

// Metadata ---------------------------------------------------------------------------------------

export const protectedResourceMetadata = () => ({
  resource: MCP_RESOURCE,
  authorization_servers: [ISSUER],
  scopes_supported: [SCOPE],
  bearer_methods_supported: ["header"],
  resource_name: "Louha",
});

export const authorizationServerMetadata = () => ({
  issuer: ISSUER,
  authorization_endpoint: `${ISSUER}/oauth/authorize`,
  token_endpoint: `${ISSUER}/oauth/token`,
  registration_endpoint: `${ISSUER}/oauth/register`,
  response_types_supported: ["code"],
  grant_types_supported: ["authorization_code", "refresh_token"],
  code_challenge_methods_supported: ["S256"],
  token_endpoint_auth_methods_supported: ["none", "client_secret_post", "client_secret_basic"],
  scopes_supported: [SCOPE],
});

export const unauthorizedMcp = (description = "Sign in required") =>
  new Response(JSON.stringify({ error: "invalid_token", error_description: description }), {
    status: 401,
    headers: {
      "content-type": "application/json",
      "www-authenticate": `Bearer resource_metadata="${ISSUER}/.well-known/oauth-protected-resource/mcp", scope="${SCOPE}", error="invalid_token", error_description="${description}"`,
    },
  });

// Errors -----------------------------------------------------------------------------------------

const oauthError = (error: string, description: string, status = 400) =>
  new Response(JSON.stringify({ error, error_description: description }), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });

// Registration -----------------------------------------------------------------------------------

const isAcceptableRedirect = (uri: string) => {
  try {
    const url = new URL(uri);
    if (url.hash) return false;
    if (url.protocol === "https:") return true;
    return url.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  } catch {
    return false;
  }
};

export const registerClient = async (body: Record<string, unknown>) => {
  const redirectUris = body.redirect_uris;
  if (!Array.isArray(redirectUris) || !redirectUris.length || redirectUris.length > 10) {
    return oauthError("invalid_redirect_uri", "redirect_uris must list 1 to 10 URIs");
  }
  if (!redirectUris.every((uri) => typeof uri === "string" && isAcceptableRedirect(uri))) {
    return oauthError("invalid_redirect_uri", "redirect_uris must be https (or http on localhost)");
  }
  const requested = body.token_endpoint_auth_method;
  const auth: RegisteredClient["auth"] =
    requested === "client_secret_post" || requested === "client_secret_basic" ? requested : "none";
  const clientName =
    typeof body.client_name === "string" ? body.client_name.slice(0, 100) : undefined;

  const clientId = await issueClientId({
    redirect_uris: redirectUris as string[],
    client_name: clientName,
    auth,
  });
  return new Response(
    JSON.stringify({
      client_id: clientId,
      ...(auth === "none"
        ? {}
        : { client_secret: clientSecretFor(clientId), client_secret_expires_at: 0 }),
      client_id_issued_at: Math.floor(Date.now() / 1000),
      client_name: clientName,
      redirect_uris: redirectUris,
      grant_types: ["authorization_code", "refresh_token"],
      response_types: ["code"],
      token_endpoint_auth_method: auth,
      scope: SCOPE,
    }),
    { status: 201, headers: { "content-type": "application/json", "cache-control": "no-store" } },
  );
};

// Authorization (browser) ------------------------------------------------------------------------

interface PendingLogin {
  clientId: string;
  clientName: string;
  redirectUri: string;
  state: string | null;
  codeChallenge: string;
  scope: string;
  email: string | null;
  codeHash: Buffer | null;
  codeSentAt: number;
  attempts: number;
  expiresAt: number;
}

/** Sign-ins in progress. In memory: a restart only means starting the connection again. */
const pending = new Map<string, PendingLogin>();
const PENDING_TTL_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 5;
const RESEND_DELAY_MS = 30 * 1000;

const sha256 = (value: string) => createHash("sha256").update(value).digest();

const cleanPending = () => {
  const now = Date.now();
  for (const [id, login] of pending) if (login.expiresAt < now) pending.delete(id);
};

const redirectWith = (redirectUri: string, params: Record<string, string | null>) => {
  const url = new URL(redirectUri);
  for (const [key, value] of Object.entries(params))
    if (value !== null) url.searchParams.set(key, value);
  return Response.redirect(url.toString(), 302);
};

/** GET /oauth/authorize: checks the request, then shows the email form. */
export const startAuthorization = async (query: Record<string, string | undefined>) => {
  const client = query.client_id ? await readClientId(query.client_id) : null;
  if (!client)
    return errorPage("Application inconnue (client_id invalide). Reconnectez le connecteur.");
  const redirectUri =
    query.redirect_uri ?? (client.redirect_uris.length === 1 ? client.redirect_uris[0] : undefined);
  if (!redirectUri || !client.redirect_uris.includes(redirectUri)) {
    return errorPage("Adresse de retour (redirect_uri) non enregistrée pour cette application.");
  }
  // From here on, errors go back to the client app.
  const state = query.state ?? null;
  if (query.response_type !== "code") {
    return redirectWith(redirectUri, { error: "unsupported_response_type", state });
  }
  if (!query.code_challenge || (query.code_challenge_method ?? "plain") !== "S256") {
    return redirectWith(redirectUri, {
      error: "invalid_request",
      error_description: "PKCE S256 required",
      state,
    });
  }
  if (query.resource && query.resource.replace(/\/+$/, "") !== MCP_RESOURCE) {
    return redirectWith(redirectUri, { error: "invalid_target", state });
  }

  cleanPending();
  const id = crypto.randomUUID();
  const clientName = client.client_name ?? "Une application";
  pending.set(id, {
    clientId: query.client_id as string,
    clientName,
    redirectUri,
    state,
    codeChallenge: query.code_challenge,
    scope: SCOPE,
    email: null,
    codeHash: null,
    codeSentAt: 0,
    attempts: 0,
    expiresAt: Date.now() + PENDING_TTL_MS,
  });
  return emailPage(id, clientName, new URL(redirectUri).origin);
};

const sendLoginCode = async (email: string, code: string) => {
  if (!resend) throw new Error("RESEND_API_KEY is not set");
  const { error } = await resend.emails.send({
    from: env.EMAIL_FROM,
    to: [email],
    subject: `Votre code de connexion Louha : ${code}`,
    text: `Bonjour,\n\nVotre code de connexion au serveur MCP Louha est : ${code}\n\nIl est valable 10 minutes. Si vous n'avez pas demandé ce code, ignorez cet email.\n\nLouha`,
  });
  if (error) throw new Error(error.message);
};

/** POST /oauth/authorize: step "email" sends a code, step "code" checks it and redirects. */
export const continueAuthorization = async (form: Record<string, string | undefined>) => {
  cleanPending();
  const login = form.pending ? pending.get(form.pending) : undefined;
  if (!login)
    return errorPage("Cette demande de connexion a expiré. Recommencez depuis votre application.");
  const id = form.pending as string;
  const origin = new URL(login.redirectUri).origin;

  if (form.step === "email") {
    const email = (form.email ?? "").trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      return emailPage(id, login.clientName, origin, "Email invalide.");
    if (login.email === email && Date.now() - login.codeSentAt < RESEND_DELAY_MS)
      return codePage(id, email, origin);

    login.email = email;
    login.attempts = 0;
    login.codeHash = null;
    // Same answer whether the email is allowed or not: the page does not reveal the list.
    if (isAllowedEmail(email)) {
      const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
      try {
        await sendLoginCode(email, code);
      } catch (error) {
        console.error(
          `[mcp-auth] cannot send login code: ${error instanceof Error ? error.message : error}`,
        );
        return emailPage(
          id,
          login.clientName,
          origin,
          "L'envoi du code a échoué. Réessayez dans un instant.",
        );
      }
      login.codeHash = sha256(code);
      login.codeSentAt = Date.now();
    }
    return codePage(id, email, origin);
  }

  if (form.step === "code") {
    if (!login.email) return emailPage(id, login.clientName, origin);
    login.attempts += 1;
    if (login.attempts > MAX_ATTEMPTS) {
      pending.delete(id);
      return errorPage("Trop de tentatives. Recommencez depuis votre application.", 429);
    }
    const given = sha256((form.code ?? "").trim());
    const valid =
      login.codeHash !== null &&
      timingSafeEqual(given, login.codeHash) &&
      isAllowedEmail(login.email);
    if (!valid) return codePage(id, login.email, origin, "Code incorrect.");

    pending.delete(id);
    console.log(`[mcp-auth] ${login.email} signed in for "${login.clientName}"`);
    const code = await issueCode({
      client_id: login.clientId,
      redirect_uri: login.redirectUri,
      code_challenge: login.codeChallenge,
      email: login.email,
      scope: login.scope,
    });
    return redirectWith(login.redirectUri, { code, state: login.state, iss: ISSUER });
  }

  return errorPage("Requête invalide.");
};

// Token endpoint ---------------------------------------------------------------------------------

const authenticateClient = async (
  form: Record<string, string | undefined>,
  authorization: string | null,
) => {
  let clientId = form.client_id;
  let clientSecret = form.client_secret;
  const basic = authorization?.match(/^Basic\s+(.+)$/i)?.[1];
  if (basic) {
    const [id, secretValue] = Buffer.from(basic, "base64").toString().split(":");
    clientId = decodeURIComponent(id ?? "");
    clientSecret = decodeURIComponent(secretValue ?? "");
  }
  const client = clientId ? await readClientId(clientId) : null;
  if (!client || !clientId) return null;
  if (client.auth !== "none" && !(clientSecret && isValidClientSecret(clientId, clientSecret)))
    return null;
  return { clientId, client };
};

export const token = async (
  form: Record<string, string | undefined>,
  authorization: string | null,
) => {
  const authenticated = await authenticateClient(form, authorization);
  if (!authenticated) return oauthError("invalid_client", "Unknown client or bad credentials", 401);
  const { clientId } = authenticated;

  if (form.resource && form.resource.replace(/\/+$/, "") !== MCP_RESOURCE) {
    return oauthError("invalid_target", `The only resource is ${MCP_RESOURCE}`);
  }

  if (form.grant_type === "authorization_code") {
    const code = form.code
      ? await redeemCode(
          form.code,
          (claims) =>
            claims.client_id === clientId &&
            (!form.redirect_uri || form.redirect_uri === claims.redirect_uri) &&
            Boolean(form.code_verifier) &&
            pkceMatches(form.code_verifier as string, claims.code_challenge),
        )
      : null;
    if (!code)
      return oauthError("invalid_grant", "Invalid, expired or already used code, or PKCE mismatch");
    if (!isAllowedEmail(code.email))
      return oauthError("access_denied", "This account is not allowed");
    return Response.json(
      await issueTokens({ sub: code.email, client_id: clientId, scope: code.scope }),
      {
        headers: { "cache-control": "no-store" },
      },
    );
  }

  if (form.grant_type === "refresh_token") {
    const refresh = form.refresh_token ? await readRefreshToken(form.refresh_token) : null;
    if (!refresh || refresh.client_id !== clientId)
      return oauthError("invalid_grant", "Invalid refresh token");
    if (!isAllowedEmail(refresh.sub))
      return oauthError("invalid_grant", "This account is no longer allowed");
    return Response.json(
      await issueTokens({ sub: refresh.sub, client_id: clientId, scope: refresh.scope }),
      {
        headers: { "cache-control": "no-store" },
      },
    );
  }

  return oauthError("unsupported_grant_type", "Use authorization_code or refresh_token");
};
