# AGENTS.md

Instructions for AI coding agents working on Louha. Read this before changing anything.

Louha is the "contract guardian" of Brévane Froid & Cuisine, a refrigeration and professional kitchen maintenance company in Paris and Lyon. It was built for the Kaoly hackathon (December 2026). What the API does is described in [`SUMMARY_API.md`](./SUMMARY_API.md).

## Repository

```
apps/api     Elysia API on Bun, TypeORM, PostgreSQL   → api.louha.fr (port 8082)
apps/app     Next.js frontend                          → louha.fr     (port 3002)
data/        Organizers' exports. Gitignored, imported once, never committed
docker-compose.yml        Local stack (Postgres on POSTGRES_PORT, 5433 on this machine)
docker-compose.prod.yml   Production stack on the VPS (ports bound to 127.0.0.1, behind nginx)
```

**Ownership:**

- **API and database:** one person.
- **Frontend:** a teammate. `apps/app` is theirs: don't change it unless asked.
- **Shared API modules:** the teammate also wrote `auth`, `users`, `ai` and `email-templates` in the API. Edit those carefully, and say what you changed.

## Commands

```sh
bun run db:up                  # Postgres in Docker
bun run dev:api                # API with watch (reads apps/api/.env)
bun run lint / lint:fix        # Biome
bun run typecheck              # every workspace
cd apps/api && bun test        # unit tests
cd apps/api && bun run migration:generate src/database/migrations/<Name>
cd apps/api && bun run migration:run
cd apps/api && bun run user:create-admin
```

Before saying something is done, run **lint, typecheck and the tests**, and report the real result.

## Working agreement

These rules come from how this project has been run since day one.

### Commits and pushes

- **Ask before every commit and every push.** Approval covers that one action only.
- **No `Co-Authored-By: Claude` trailer** or any other AI attribution in commits or PRs. The author is the user's own git identity.
- **Commit only what the change needs:**
  - Never commit `summary.md` (the teammate's notes).
  - Never commit `.env` files.
  - Never commit a `README.md` change that is only a trailing newline added by the formatter.
  - Stage paths explicitly. Never `git add -A` without excluding those.
- **Message style:** Conventional Commits (`feat(api): …`, `fix(api): …`, `docs: …`), a short subject, then bullet points.
- **Fetch first:** run `git fetch` before committing. The teammate pushes often. Rebase on top (`git pull --rebase --autostash`), and resolve conflicts by keeping both sides' intent.
- **Scan for secrets:** before committing, check the staged diff for keys (`re_…`, `sk-ant…`, `whsec_…`) and personal email addresses.

### Secrets and private data

- **Never print secret values.** To check a `.env`, list names only:
  `grep -oE '^[A-Z_]+=.' .env | sed 's/=.$/ ✓/'`.
- **Keep private details out of the repo:** the server IP, allowed emails and personal addresses go in `.env`, never in committed files.
- **The data is synthetic.** Never email, call or message anyone it mentions. Send test emails only to `@louha.fr` addresses (Resend receives every address there), or to an address the user gives explicitly.

### Processes and the machine

- **Stop only the processes you started,** by PID, after checking the command line (`ps -p <pid> -o command=`). The user often has `bun run dev` running on port 8082. Use another port, such as 8099, for test servers.
- **The user's dev server reloads your code:** it runs `bun --watch`, so it picks up your edits and also starts the background syncs and scheduled jobs. Expect it to write to the local database.
- **Before deleting or overwriting data** (local database rows, the production database, containers), look at what's there first and say what will be lost.
- **Production database changes need explicit approval:** for example `TRUNCATE`, a data replacement or a backfill. Explain the impact first; a replacement changes every UUID and wipes accounts and live emails.

### Style of answers

- **Lead with the outcome,** then what changed, then what the user has to do. Keep it short.
- **Be honest about verification:** say what was tested and how, and what wasn't. When the real Claude API can't be used (no credits), test against a fake server and say so (skill `test-ai-without-credits`).
- **When proposing features,** check the data first and back the proposal with real counts.

## Code conventions (API)

- **Modules:** `apps/api/src/modules/<name>/` with `*.controller.ts` (Elysia routes) and `*.service.ts` (logic). Shared helpers live in `src/common/`.
- **CRUD:** generic CRUD comes from `createResourceController` (`src/common/resource`), registered in `src/modules/resources.ts`.
  - Imported tables are read-only in production (`writable: !env.READ_ONLY_IMPORT`).
  - Unknown filters, sort fields and relations must return 400, not be ignored.
- **Errors:** throw `badRequest`, `notFound`, `unauthorized` or `new HttpError(status, msg)` from `src/common/http-error.ts`.
- **Auth:** every route requires a JWT, except those in `PUBLIC_ROUTES` (`modules/auth/auth.guard.ts`).
  - A new public route must be added there and to `auth.guard.test.ts`.
  - `/mcp` uses its own OAuth tokens (`modules/mcp-auth`).
- **Settings:** add them in `src/config/env.ts` with a comment. Then add them to `.env.example`, `apps/api/.env.example`, and the `api` environment in `docker-compose.prod.yml`. Without the compose entry, production never sees the setting.
- **Language:**
  - Code, identifiers and comments are in English.
  - Text shown to users is in French: sign-in pages, email bodies, AI prompts for French output.
  - Domain values stay in French, as in the data: `actif`, `echu_non_renouvele`, `brouillon`, `a_faire`, `panne`…
- **Dates:** the business clock is Paris time.
  - `timestamp` columns (without time zone) hold Paris wall time. Write them as SQL literals with `parisTimestamp(date, time)` (`src/common/paris-time.ts`), never as a JS `Date`: the driver shifts a `Date` by the process time zone (Paris on a Mac, UTC in Docker).
  - Read dates back with `to_char` in SQL when exact text matters.
- **The data's "today":** it is `env.REFERENCE_DATE` (`2026-12-01`), the date the exports stop. Business calculations (renewals, risk, schedule) use it. Real-world app state (task due dates, job schedules) uses the real clock.
- **AI:**
  - Model `claude-opus-5-5`, through `modules/ai`.
  - The chat, the MCP server and the jobs share one tool list (`modules/mcp/tools.ts`); add new data tools there (skill `add-data-tool`).
  - Every AI feature must still work, in a plainer form, when Claude is unavailable (`isAiConfigured`, try/catch fallback).
- **Jobs:** use `registerJob` in `modules/jobs`. Jobs create tasks and drafts only. **Nothing is sent to a client without a person validating it.**
- **Email:** sent from `contact@louha.fr` through `modules/outbound`, so the email is saved, threaded (`contact+<token>@louha.fr` reply address) and logged. Mail from our own domain is skipped on ingest.

## Database rules

- **Schema changes go through migrations.** Generate them, then **read the SQL before running it** (skill `db-migration`). TypeORM turns a column type change into `DROP COLUMN` + `ADD COLUMN`, which loses data. Rewrite it as `ALTER COLUMN … TYPE`.
- **The legacy import was one-off:** `bun run db:import` (`--reset` to start again) loaded the exports once. New data comes from the app, never from re-importing.
- **Production data** is moved with a compressed dump plus `rsync --partial`, then restored in one transaction (skill `push-data-to-prod`). A single long SSH stream from this machine breaks.

## Project skills

Step-by-step procedures live in `.claude/skills/`:

| Skill | When |
|---|---|
| `deploy-vps` | Shipping the code to production and checking it |
| `db-migration` | Any entity or schema change |
| `push-data-to-prod` | Copying or replacing production data from the local database |
| `add-resource` | A new table with its REST endpoints |
| `add-data-tool` | Giving the AI chat and the MCP server a new data capability |
| `add-scheduled-job` | A new background job (cron-like) |
| `test-ai-without-credits` | Testing Claude-powered code with a fake Anthropic server |
