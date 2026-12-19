import { type NextRequest, NextResponse } from "next/server";
import { canOpen, isRole, ROLE_COOKIE, ROLES, TOKEN_COOKIE } from "@/lib/session/roles";

const PUBLIC_PAGES = new Set(["/connexion"]);

/**
 * Optimistic check on the cookies only: no session goes to the sign-in page, each role to the
 * pages it can open. The API checks the token itself (see app/(espace)/layout.tsx).
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (PUBLIC_PAGES.has(pathname)) return NextResponse.next();

  const role = request.cookies.get(ROLE_COOKIE)?.value;
  if (!request.cookies.has(TOKEN_COOKIE) || !isRole(role)) {
    return NextResponse.redirect(new URL("/connexion", request.url));
  }
  if (!canOpen(role, pathname))
    return NextResponse.redirect(new URL(ROLES[role].home, request.url));
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api/|_next/static|_next/image|favicon.ico).*)"],
};
