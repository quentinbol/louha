"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { apiUrl } from "./api-url";
import { isRole, ROLE_COOKIE, ROLES, type Role, TOKEN_COOKIE } from "./roles";

/** `values` refills the form after a refusal (React resets it), password excluded. */
export type AuthState = { error: string; values?: Record<string, string> } | null;

const field = (form: FormData, name: string) => {
  const value = form.get(name);
  return typeof value === "string" ? value.trim() : "";
};

const WRONG_CREDENTIALS = "Email ou mot de passe incorrect.";

/**
 * Sends the form to an API auth route, which answers a token, then opens the chosen space.
 * `errors` turns the API's refusal codes into messages for the form.
 */
async function openSession(
  path: "/auth/login" | "/auth/signup",
  body: Record<string, string>,
  role: Role,
  errors: Record<number, string>,
): Promise<AuthState> {
  let response: Response;
  try {
    response = await fetch(apiUrl(path), {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    return { error: "Le serveur ne répond pas. Réessayez dans un instant." };
  }
  if (!response.ok) {
    const { password: _password, ...values } = body;
    return {
      error: errors[response.status] ?? "Une erreur est survenue. Réessayez dans un instant.",
      values,
    };
  }

  const { token, expiresAt } = (await response.json()) as { token: string; expiresAt: string };
  const options = {
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    expires: new Date(expiresAt),
  } as const;
  const store = await cookies();
  store.set(TOKEN_COOKIE, token, options);
  store.set(ROLE_COOKIE, role, options);
  redirect(ROLES[role].home);
}

export async function signIn(_: AuthState, form: FormData): Promise<AuthState> {
  const role = form.get("role");
  if (!isRole(role)) return { error: "Choisissez un espace." };
  return openSession(
    "/auth/login",
    { email: field(form, "email"), password: form.get("password")?.toString() ?? "" },
    role,
    { 400: WRONG_CREDENTIALS, 401: WRONG_CREDENTIALS, 422: WRONG_CREDENTIALS },
  );
}

export async function signOut() {
  const store = await cookies();
  store.delete(TOKEN_COOKIE);
  store.delete(ROLE_COOKIE);
  redirect("/connexion");
}
