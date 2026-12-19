# Build context: repository root.

FROM oven/bun:1.5-slim AS base
WORKDIR /app

# Install all workspace dependencies needed by the API
FROM base AS deps
COPY package.json bun.lock ./
COPY apps/api/package.json apps/api/
COPY apps/app/package.json apps/app/
RUN bun install --frozen-lockfile --filter @louha/api

# Development (hot reload, used by docker-compose.yml)
FROM deps AS dev
ENV NODE_ENV=development
COPY apps/api apps/api
WORKDIR /app/apps/api
EXPOSE 8082
CMD ["bun", "--watch", "src/index.ts"]

# Production dependencies only
FROM base AS prod-deps
COPY package.json bun.lock ./
COPY apps/api/package.json apps/api/
COPY apps/app/package.json apps/app/
RUN bun install --frozen-lockfile --production --filter @louha/api

# Production runtime
FROM base AS runner
ENV NODE_ENV=production
COPY --from=prod-deps --chown=bun:bun /app ./
COPY --chown=bun:bun apps/api apps/api
WORKDIR /app/apps/api
USER bun
EXPOSE 8082
CMD ["bun", "src/index.ts"]
