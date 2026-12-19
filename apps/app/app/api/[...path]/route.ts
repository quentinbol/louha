import { type NextRequest, NextResponse } from "next/server";
import { apiUrl } from "@/lib/session/api-url";
import { TOKEN_COOKIE } from "@/lib/session/roles";

/**
 * Relays the browser's calls to the Louha API with the token of the httpOnly cookie, so the
 * token never reaches client code. Each path segment is encoded: a call can only reach API_URL.
 */
async function relay(request: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params;
  const target = apiUrl(`/${path.map(encodeURIComponent).join("/")}${request.nextUrl.search}`);

  const headers = new Headers({ accept: "application/json" });
  const contentType = request.headers.get("content-type");
  if (contentType) headers.set("content-type", contentType);
  const token = request.cookies.get(TOKEN_COOKIE)?.value;
  if (token) headers.set("authorization", `Bearer ${token}`);

  const hasBody = request.method !== "GET" && request.method !== "HEAD";
  const upstream = await fetch(target, {
    method: request.method,
    headers,
    body: hasBody ? await request.arrayBuffer() : undefined,
  });

  const response = new NextResponse(upstream.body, {
    status: upstream.status,
    headers: { "content-type": upstream.headers.get("content-type") ?? "application/json" },
  });
  // Expired or revoked token: drop it so the next page load goes back to the sign-in page.
  if (upstream.status === 401) response.cookies.delete(TOKEN_COOKIE);
  return response;
}

export { relay as DELETE, relay as GET, relay as PATCH, relay as POST, relay as PUT };
