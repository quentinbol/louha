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
  CORS_ORIGIN: Bun.env.CORS_ORIGIN ?? "http://localhost:3002",
  /** true = tables imported from the legacy exports are GET-only (production). */
  READ_ONLY_IMPORT: Bun.env.READ_ONLY_IMPORT === "true",
  /** "Today" for the contract computations. The dataset was exported on 2026-12-01. */
  REFERENCE_DATE: Bun.env.REFERENCE_DATE ?? "2026-12-01",
  /** Public URL of this API, used in links returned to AI assistants. */
  PUBLIC_API_URL: (Bun.env.PUBLIC_API_URL ?? "https://api.louha.fr").replace(/\/+$/, ""),
  /** Scheduled jobs (renewal drafts, deadlines from messages, morning brief). false = off. */
  JOBS_ENABLED: (Bun.env.JOBS_ENABLED ?? "true") !== "false",
  /** Who receives the morning brief by email (comma-separated). Empty: the brief is only stored. */
  BRIEF_RECIPIENTS: (Bun.env.BRIEF_RECIPIENTS ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean),
  /** Emails allowed to sign in to the MCP server (OAuth, one-time code by email). Empty = nobody. */
  MCP_ALLOWED_EMAILS: (Bun.env.MCP_ALLOWED_EMAILS ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean),
  /** Resend (inbound emails). Server-side only. */
  RESEND_API_KEY: Bun.env.RESEND_API_KEY || null,
  /** Sender of outgoing emails; replies come back through Resend receiving on the same domain. */
  EMAIL_FROM: Bun.env.EMAIL_FROM ?? "Louha <contact@louha.fr>",
  /**
   * Who really receives the emails sent from the chat (comma-separated addresses or @domains), besides
   * our own domain. Others go to our test mailbox instead. "*" = everyone.
   */
  EMAIL_LIVE_RECIPIENTS: (Bun.env.EMAIL_LIVE_RECIPIENTS ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean),
  /** Signing secret of the Resend webhook (email.received). */
  RESEND_WEBHOOK_SECRET: Bun.env.RESEND_WEBHOOK_SECRET || null,
  /** Background sync of received emails, in seconds (0 = off). Catches missed webhooks. */
  RESEND_SYNC_INTERVAL_SECONDS: Number(Bun.env.RESEND_SYNC_INTERVAL_SECONDS ?? 60),
  /** Microsoft Teams via Graph (app registration, client credentials). Server-side only. */
  MS_TENANT_ID: Bun.env.MS_TENANT_ID || null,
  MS_CLIENT_ID: Bun.env.MS_CLIENT_ID || null,
  MS_CLIENT_SECRET: Bun.env.MS_CLIENT_SECRET || null,
  /** Comma-separated team ids to sync; empty = every team the app can see. */
  TEAMS_TEAM_IDS: (Bun.env.TEAMS_TEAM_IDS ?? "")
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean),
  /** Teams polling interval in seconds (0 = off) and how far back the first sync goes. */
  TEAMS_SYNC_INTERVAL_SECONDS: Number(Bun.env.TEAMS_SYNC_INTERVAL_SECONDS ?? 60),
  TEAMS_SYNC_LOOKBACK_DAYS: Number(Bun.env.TEAMS_SYNC_LOOKBACK_DAYS ?? 7),
  /** Claude API key (/ai routes). Server-side only, never sent to the frontend. */
  ANTHROPIC_API_KEY: Bun.env.ANTHROPIC_API_KEY || null,
} as const;

export const isProduction = env.NODE_ENV === "production";
