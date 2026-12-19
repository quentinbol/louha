/** Server-side address of the Louha API (API_URL), never sent to the browser. */
export function apiUrl(path: string): URL {
  const base = process.env.API_URL;
  if (!base) throw new Error("API_URL is not set (see apps/app/.env.example)");
  return new URL(path, base);
}
