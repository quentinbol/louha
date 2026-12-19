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
} as const;

export const isProduction = env.NODE_ENV === "production";
