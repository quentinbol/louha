const required = (key: string): string => {
  const value = Bun.env[key];
  if (!value) throw new Error(`Missing required environment variable: ${key}`);
  return value;
};

export const env = {
  NODE_ENV: Bun.env.NODE_ENV ?? "development",
  PORT: Number(Bun.env.PORT ?? 8082),
  DATABASE_URL: required("DATABASE_URL"),
  CORS_ORIGIN: Bun.env.CORS_ORIGIN ?? "http://localhost:3002",
  /** true = tables imported from the legacy exports are GET-only (production). */
  READ_ONLY_IMPORT: Bun.env.READ_ONLY_IMPORT === "true",
  /** "Today" for the contract computations. The dataset was exported on 2026-12-01. */
  REFERENCE_DATE: Bun.env.REFERENCE_DATE ?? "2026-12-01",
  /** Server-side only, never sent to the frontend. */
  ANTHROPIC_API_KEY: Bun.env.ANTHROPIC_API_KEY ?? null,
} as const;

export const isProduction = env.NODE_ENV === "production";
