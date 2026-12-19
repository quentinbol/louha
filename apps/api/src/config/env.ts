const required = (key: string): string => {
  const value = Bun.env[key];
  if (!value) throw new Error(`Missing required environment variable: ${key}`);
  return value;
};

/** HS256 needs at least 256 bits. */
const jwtSecret = (): string => {
  const value = required("JWT_SECRET");
  if (value.length < 32) throw new Error("JWT_SECRET must be at least 32 characters long");
  return value;
};

const positiveInteger = (key: string, fallback: number): number => {
  const value = Number(Bun.env[key] || fallback);
  if (!Number.isInteger(value) || value <= 0) throw new Error(`${key} must be a positive integer`);
  return value;
};

export const env = {
  NODE_ENV: Bun.env.NODE_ENV ?? "development",
  PORT: Number(Bun.env.PORT ?? 8082),
  DATABASE_URL: required("DATABASE_URL"),
  /** Signs the access tokens. Changing it logs everybody out. */
  JWT_SECRET: jwtSecret(),
  JWT_TTL_SECONDS: positiveInteger("JWT_TTL_SECONDS", 12 * 60 * 60),
  /** Invite code asked at signup. Unset: open signup in development, disabled in production. */
  SIGNUP_CODE: Bun.env.SIGNUP_CODE || null,
  CORS_ORIGIN: Bun.env.CORS_ORIGIN ?? "http://localhost:3002",
  /** true = tables imported from the legacy exports are GET-only (production). */
  READ_ONLY_IMPORT: Bun.env.READ_ONLY_IMPORT === "true",
  /** "Today" for the contract computations. The dataset was exported on 2026-12-01. */
  REFERENCE_DATE: Bun.env.REFERENCE_DATE ?? "2026-12-01",
  /** Server-side only, never sent to the frontend. */
  ANTHROPIC_API_KEY: Bun.env.ANTHROPIC_API_KEY ?? null,
} as const;

export const isProduction = env.NODE_ENV === "production";
