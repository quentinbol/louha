import { type NextRequest, NextResponse } from "next/server";
import { fetchApi } from "@/lib/session/api-token";
import { apiUrl } from "@/lib/session/api-url";

/** Accounts and passwords: never reachable from the app, which anyone can open without a login. */
const BLOCKED = /^\/+(auth|users)(\/|$)/;

/**
 * Relays the browser's calls to the Louha API with the app's own token, which never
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

  const hasBody = request.method !== "GET" && request.method !== "HEAD";
  const body = hasBody ? await request.arrayBuffer() : undefined;

  let upstream: Response;
  try {
    upstream = await fetchApi(target, { method: request.method, headers, body });
  } catch (error) {
    console.error("API relay failed:", error);
    return NextResponse.json({ error: "API unavailable" }, { status: 502 });
  }

  return new NextResponse(upstream.body, {
    status: upstream.status,
    headers: { "content-type": upstream.headers.get("content-type") ?? "application/json" },
  });
}

export { relay as DELETE, relay as GET, relay as PATCH, relay as POST, relay as PUT };
