import { type NextRequest, NextResponse } from "next/server";
import { apiUrl } from "@/lib/session/api-url";
import { fetchApi } from "@/lib/session/fetch-api";

/** Accounts and passwords: never reachable from the app, which anyone can open without a login. */
const BLOCKED = /^\/+(auth|users)(\/|$)/;

/** One random id per browser: with no login, it keeps each visitor's chat history their own. */
const VISITOR_COOKIE = "louha-visitor";
const VISITOR_MAX_AGE = 60 * 60 * 24 * 365;
const CHAT_HISTORY = /^\/ai\/conversations(\/|$)/;
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

/**
 * Relays the browser's calls to the Louha API with the app's own key, which never
 * reaches client code. Each path segment is encoded: a call can only reach API_URL.
 */
async function relay(request: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params;
  const target = apiUrl(`/${path.map(encodeURIComponent).join("/")}${request.nextUrl.search}`);

  if (BLOCKED.test(target.pathname)) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const headers = new Headers({ accept: "application/json" });
  const contentType = request.headers.get("content-type");
  if (contentType) headers.set("content-type", contentType);

  const savedVisitor = request.cookies.get(VISITOR_COOKIE)?.value;
  let newVisitor: string | undefined;
  if (CHAT_HISTORY.test(target.pathname)) {
    if (!savedVisitor || !UUID.test(savedVisitor)) newVisitor = crypto.randomUUID();
    headers.set("x-visitor-id", newVisitor ?? (savedVisitor as string));
  }

  const hasBody = request.method !== "GET" && request.method !== "HEAD";
  const body = hasBody ? await request.arrayBuffer() : undefined;

  let upstream: Response;
  try {
    upstream = await fetchApi(target, { method: request.method, headers, body });
  } catch (error) {
    console.error("API relay failed:", error);
    return NextResponse.json({ error: "API unavailable" }, { status: 502 });
  }

  const response = new NextResponse(upstream.body, {
    status: upstream.status,
    headers: { "content-type": upstream.headers.get("content-type") ?? "application/json" },
  });
  if (newVisitor) {
    response.cookies.set(VISITOR_COOKIE, newVisitor, {
      path: "/",
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: VISITOR_MAX_AGE,
    });
  }
  return response;
}

export { relay as DELETE, relay as GET, relay as PATCH, relay as POST, relay as PUT };
