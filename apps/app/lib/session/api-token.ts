import { apiUrl } from "./api-url";

/**
 * The app has no login: its server signs in to the API with one shared account (DEMO_EMAIL,
 * DEMO_PASSWORD) and keeps the token in memory. It is never sent to the browser.
 */
const RENEW_BEFORE_MS = 60_000;

interface Session {
  token: string;
  expiresAt: number;
}

let current: Promise<Session> | null = null;

async function login(): Promise<Session> {
  const { DEMO_EMAIL: email, DEMO_PASSWORD: password } = process.env;
  if (!email || !password) {
    throw new Error("DEMO_EMAIL and DEMO_PASSWORD are not set (see apps/app/.env.example)");
  }
  const response = await fetch(apiUrl("/auth/login"), {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  if (!response.ok) throw new Error(`The API refused the app's account (${response.status})`);
  const { token, expiresAt } = (await response.json()) as { token: string; expiresAt: string };
  return { token, expiresAt: Date.parse(expiresAt) };
}

/** Simultaneous calls share one login; a failed one is not kept. */
function openSession(): Promise<Session> {
  const session = login();
  current = session;
  session.catch(() => {
    if (current === session) current = null;
  });
  return session;
}

/** The current token, or a new one when it is about to expire or is the `refused` one. */
async function apiToken(refused?: string): Promise<string> {
  const session = current;
  if (session) {
    const { token, expiresAt } = await session;
    if (token !== refused && expiresAt - Date.now() > RENEW_BEFORE_MS) return token;
    if (current === session) current = null;
  }
  return (await (current ?? openSession())).token;
}

/** Calls the API as the app's account, with a new login if the token was revoked. */
export async function fetchApi(target: URL, init: RequestInit & { headers: Headers }) {
  const send = (token: string) => {
    init.headers.set("authorization", `Bearer ${token}`);
    return fetch(target, init);
  };
  const token = await apiToken();
  const response = await send(token);
  return response.status === 401 ? send(await apiToken(token)) : response;
}
