import { createHmac } from "node:crypto";

/** Same derivation as `appKey` in apps/api/src/modules/auth/auth.service.ts. */
function appKey(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("JWT_SECRET is not set (see apps/app/.env.example)");
  return createHmac("sha256", secret).update("louha-app").digest("base64url");
}

/** The app has no login: its server calls the API as the admin. The key never reaches the browser. */
export function fetchApi(target: URL, init: RequestInit & { headers: Headers }) {
  init.headers.set("authorization", `Bearer ${appKey()}`);
  return fetch(target, init);
}
