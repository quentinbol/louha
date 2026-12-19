import { cookies } from "next/headers";
import { apiUrl } from "./api-url";
import { isRole, ROLE_COOKIE, type Role, TOKEN_COOKIE } from "./roles";

export interface SessionUser {
  id: string;
  email: string;
  name: string;
}

export async function currentRole(): Promise<Role | null> {
  const value = (await cookies()).get(ROLE_COOKIE)?.value;
  return isRole(value) ? value : null;
}

/** The account of the token cookie, checked by the API. null when missing, expired or revoked. */
export async function currentUser(): Promise<SessionUser | null> {
  const token = (await cookies()).get(TOKEN_COOKIE)?.value;
  if (!token) return null;
  const response = await fetch(apiUrl("/auth/me"), {
    headers: { authorization: `Bearer ${token}` },
  });
  return response.ok ? response.json() : null;
}
