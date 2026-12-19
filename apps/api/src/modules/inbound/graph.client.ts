import { env } from "../../config/env";

/**
 * Minimal Microsoft Graph client, app-only (client credentials): no user sign-in, the token is
 * cached until shortly before it expires. Throttled calls (429) are retried after Retry-After.
 */

const GRAPH = "https://graph.microsoft.com/v1.0";

export const graphConfigured = Boolean(
  env.MS_TENANT_ID && env.MS_CLIENT_ID && env.MS_CLIENT_SECRET,
);

export class GraphError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

let token: { value: string; expiresAt: number } | null = null;

const accessToken = async () => {
  if (token && Date.now() < token.expiresAt) return token.value;
  const response = await fetch(
    `https://login.microsoftonline.com/${env.MS_TENANT_ID}/oauth2/v2.0/token`,
    {
      method: "POST",
      body: new URLSearchParams({
        grant_type: "client_credentials",
        client_id: env.MS_CLIENT_ID ?? "",
        client_secret: env.MS_CLIENT_SECRET ?? "",
        scope: "https://graph.microsoft.com/.default",
      }),
    },
  );
  const body = (await response.json()) as {
    access_token?: string;
    expires_in?: number;
    error?: string;
    error_description?: string;
  };
  if (!response.ok || !body.access_token) {
    throw new GraphError(
      response.status,
      body.error ?? "token_error",
      `Microsoft sign-in failed: ${body.error_description?.split("\r\n")[0] ?? body.error}`,
    );
  }
  token = {
    value: body.access_token,
    expiresAt: Date.now() + ((body.expires_in ?? 3600) - 120) * 1000,
  };
  return token.value;
};

/** GET a Graph path (or a full @odata.nextLink URL). */
export const graphGet = async <T>(pathOrUrl: string, attempt = 0): Promise<T> => {
  const url = pathOrUrl.startsWith("https://") ? pathOrUrl : `${GRAPH}${pathOrUrl}`;
  const response = await fetch(url, {
    headers: { authorization: `Bearer ${await accessToken()}` },
  });

  if (response.status === 429 && attempt < 3) {
    const wait = Number(response.headers.get("retry-after") ?? 5);
    await Bun.sleep(Math.min(wait, 60) * 1000);
    return graphGet(pathOrUrl, attempt + 1);
  }
  if (!response.ok) {
    const body = (await response.json().catch(() => ({}))) as {
      error?: { code?: string; message?: string };
    };
    throw new GraphError(
      response.status,
      body.error?.code ?? String(response.status),
      `Graph ${response.status} on ${url.replace(GRAPH, "")}: ${body.error?.message ?? response.statusText}`,
    );
  }
  return (await response.json()) as T;
};

/** Follows @odata.nextLink until `stop` says enough or the list ends. */
export const graphPages = async <T>(
  path: string,
  stop: (item: T) => boolean = () => false,
  maxPages = 20,
) => {
  const items: T[] = [];
  let next: string | undefined = path;
  for (let page = 0; next && page < maxPages; page++) {
    const body: { value: T[]; "@odata.nextLink"?: string } = await graphGet(next);
    for (const item of body.value) {
      if (stop(item)) return items;
      items.push(item);
    }
    next = body["@odata.nextLink"];
  }
  return items;
};
