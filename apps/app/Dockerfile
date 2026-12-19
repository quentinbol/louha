# Build context: repository root.

FROM oven/bun:1.5-slim AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

# Install all workspace dependencies needed by the web app
FROM base AS deps
COPY package.json bun.lock ./
COPY apps/api/package.json apps/api/
COPY apps/app/package.json apps/app/
RUN bun install --frozen-lockfile --filter @louha/app

# Development (hot reload, used by docker-compose.yml)
FROM deps AS dev
ENV NODE_ENV=development
COPY apps/app apps/app
WORKDIR /app/apps/app
EXPOSE 3002
CMD ["bun", "--bun", "next", "dev", "--port", "3002"]

# Production build
FROM deps AS build
ENV NODE_ENV=production
COPY apps/app apps/app
WORKDIR /app/apps/app
RUN bun --bun next build

# Production runtime (Next.js standalone output)
FROM base AS runner
ENV NODE_ENV=production \
    PORT=3002 \
    HOSTNAME=0.0.0.0
COPY --from=build --chown=bun:bun /app/apps/app/.next/standalone ./
COPY --from=build --chown=bun:bun /app/apps/app/.next/static ./apps/app/.next/static
COPY --from=build --chown=bun:bun /app/apps/app/public ./apps/app/public
USER bun
EXPOSE 3002
CMD ["bun", "apps/app/server.js"]
