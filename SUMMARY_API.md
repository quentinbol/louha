# Louha API: what has been built

Backend of Louha, the "contract guardian" for Brévane Froid & Cuisine (Kaoly hackathon, December 2026).

- Production: `https://api.louha.fr`. Interactive docs: `https://api.louha.fr/docs`
- Code: `apps/api`, an Elysia app on Bun, with PostgreSQL through TypeORM

---

## 1. Stack and running it

| | |
|---|---|
| Runtime | Bun 1.5, Elysia 1.4, TypeScript |
| Database | PostgreSQL 18, TypeORM with migrations (`apps/api/src/database/migrations`) |
| AI | Anthropic SDK, model `claude-sonnet-5-5` |
| Email | Resend: receiving, sending, MCP sign-in codes |
| Deployment | Docker Compose: `docker-compose.yml` locally, `docker-compose.prod.yml` on the VPS |

**Locally:**

```sh
bun run db:up                 # Postgres in Docker (port from POSTGRES_PORT, 5433 here)
cd apps/api && bun run dev    # API on http://localhost:8082
```

**Production (VPS):**

```sh
git pull
docker compose -f docker-compose.prod.yml up -d --build
```

Migrations run automatically when the API starts. nginx proxies `api.louha.fr` to `127.0.0.1:8082`. Set `proxy_read_timeout 300s` there, because AI answers can take more than 60 seconds.

---

## 2. Data

The organizers' exports (CSV, JSONL, Markdown in `data/`, not committed) were imported **once** with `bun run db:import` (`apps/api/scripts/import-legacy.ts`). From now on, data comes from the app.

**16 imported tables.** Paris and Lyon are merged, with a `branch` column:

- `clients`, `contracts`, `equipment`
- `interventions`, `intervention_parts`, `quotes`, `invoices`, `warranty_claims`
- `calls`, `emails`, `teams_messages`
- `employees`, `technician_shifts`, `parts`, `van_stock_items`
- `documents` (internal memos and staff interviews)

Some volumes: 5,381 clients · 1,675 contracts · 54,083 visits · 41,324 invoices · 93,113 calls · 37,462 emails · 10,830 Teams messages.

**App tables:**

| Table | Purpose |
|---|---|
| `users`, `password_resets` | Team accounts |
| `proposals` | Renewal proposals: `brouillon` → `validee` → `envoyee` → `signee` / `refusee` |
| `activities` | Event log: calls, emails sent, morning briefs… |
| `email_templates` | The company's own email wording (the renewal email for now) |
| `tasks` | The calendar (see §7) |
| `ai_conversations`, `ai_messages` | Saved AI chat history, private to each user |
| `job_states` | Last run of each scheduled job, and whether it is on |
| `automations` | Automations written in the app |

**Gaps in the exports that the import fixed:**

- **Contract end dates:** active contracts had no end date; it's now computed as start date or last renewal + 1 year − 1 day.
- **Lyon dates:** Lyon dates were misread as 2020.
- **Lyon technicians:** technicians named by initials were matched using hire dates and the shift schedule.
- **Lyon machines:** machines described in free text were matched to the client's machine (5,410 of 5,808).
- **Lyon contract links:** Lyon visits and invoices were linked to their contract.
- **Email links:** emails were linked to their client and contract, using the contract number, sender address, invoice number, the sender's domain, and the rest of the conversation.
- **Duplicates:** exact duplicate visits were removed.

**What still can't be resolved:** 1,747 Lyon visits whose initials match two technicians working that day, and links to records that don't exist anywhere in the exports.

---

## 3. Authentication

- **JWT:** every route needs `Authorization: Bearer <token>` (`POST /auth/login`), except `/health`, the Resend webhook and the MCP sign-in routes.
- **Accounts:** an admin creates them, and there's no public signup. The first admin comes from `bun run user:create-admin`.
- **Read-only imports:** in production (`READ_ONLY_IMPORT`), imported tables only accept `GET`. Only app tables accept writes.

| Route | |
|---|---|
| `POST /auth/login`, `GET /auth/me`, `POST /auth/change-password` | Session |
| `POST /auth/forgot-password`, `/auth/forgot-password/verify`, `/auth/reset-password` | Password reset by email code |
| `/users` (admin) | List, create, update and delete accounts |

---

## 4. REST resources (generic CRUD)

Each table has `GET /`, `GET /:id`, `POST`, `PATCH /:id` and `DELETE /:id`:

`/clients` `/contracts` `/equipment` `/interventions` `/intervention-parts` `/quotes` `/invoices` `/calls` `/emails` `/teams-messages` `/employees` `/technician-shifts` `/parts` `/van-stock-items` `/warranty-claims` `/documents` `/proposals` `/activities` `/tasks`

```
GET /contracts?status=actif&branch=lyon&sort=-endDate&page=1&limit=50
GET /interventions?scheduledDate[gte]=2026-12-01&technicianId=null&include=client,technician
GET /clients?q=vasseur
GET /clients/CLI-10000          ← by UUID or by the original reference
```

- **Lists:** responses are `{ data, meta }`, and single records are `{ data }`.
- **Strict queries:** an unknown filter, sort field or relation returns a **400** that lists the allowed values, so a typo doesn't quietly return wrong figures.

---

## 5. "Brain": the contract guardian

| Route | Returns |
|---|---|
| `GET /brain/stats` | Dashboard: 223 contracts lost (€306k a year); renewal rate 72.1% with a proposal vs 16.8% without |
| `GET /brain/echeances?days=90` | Active contracts reaching their end date: proposal sent?, preventive visits done vs due, risk level, reasons |
| `GET /brain/perdus` | Lost contracts: did the client write to us?, visits since the end date, the argument to use |
| `GET /brain/contracts/:ref` | Full contract card: price comparison of the 4 options (no contract, Essentiel, Confort, Premium), the argument, and the source of each figure |
| `GET /brain/inbox` | Unanswered customer emails, each with a category and a verdict |
| `POST /brain/proposals/:id/send` | Sends a proposal by email (using the renewal template) |
| `POST /brain/proposals/:id/sign` | Marks a proposal as signed |
| `/email-templates` | Read, edit (admin), reset and preview the email wording, with `{{ variables }}` |

---

## 6. Email (Resend) and Teams

**Receiving:**

- **How it arrives:** everything sent to `@louha.fr` comes in through the webhook (`POST /webhooks/resend`, signature-checked) and through a sync every 60 seconds.
- **Linking and sorting:** each email is linked to its client and contract, and categorized as `panne`, `relance`, `plus_sous_contrat`, `contestation_facture`, `devis` and so on.

**Sending:**

- **Endpoint:** `POST /emails/send` sends a new email or a reply.
- **Sender:** `Louha <contact@louha.fr>`.
- **What's saved:** every sent email is stored as outbound and logged as an activity. The client's original email is marked as answered.
- **Threading:** a reply address like `contact+<token>@louha.fr` puts the client's answer back in the right conversation.

**Microsoft Teams:**

- **Real sync:** built with Microsoft Graph (channel messages every 60 seconds; `MS_TENANT_ID`, `MS_CLIENT_ID`, `MS_CLIENT_SECRET`). **No tenant is connected yet.**
- **Simulation:** until one is, `POST /inbound/teams/mock` delivers realistic channel messages, scripted or typed, stored exactly like the real sync stores them. It then runs the deadline job straight away.

  ```
  POST /inbound/teams/mock                    → next scripted message
  POST /inbound/teams/mock { "count": 8 }     → the whole script
  POST /inbound/teams/mock { "channel": "#commerce", "author": "Rachid Masson", "text": "… avant vendredi" }
  ```

- **Status:** `GET /inbound/status` shows both channels: configuration, last sync, counts, and the Teams mode (`graph` or `simulation`).

---

## 7. Task calendar and scheduled jobs

**Tasks:**

- **Fields:** each task has a due date, a priority, a source, and links to the client, contract, proposal, email or Teams message.
- **Calendar:** `GET /tasks/calendar?from=2026-12-19&to=2026-12-31` returns tasks grouped by day, with `dueDate` and `dueTime`.
- **Tasks:** `/tasks` has full CRUD. Mark one done with `PATCH { "status": "fait" }`.

**Jobs:** they run inside the API on Paris time. Their last run is stored, so a restart never runs a daily job twice. They create tasks and drafts only; **nothing is sent automatically**.

| Job | When | What it does |
|---|---|---|
| `renewal_drafts` | Daily, 6:30 | Every contract ending within 60 days with no proposal gets a draft proposal (recommended plan and price) and a "validate and send" task. Claude writes the internal argument. |
| `message_deadlines` | Every 5 min | Claude reads new live emails and Teams messages and turns dated requests ("avant vendredi") into tasks. Each message is read only once. |
| `morning_brief` | Weekdays, 7:00 | Claude writes the day's priorities using the data tools. The brief is saved as an activity and emailed to `BRIEF_RECIPIENTS`. |

`GET /jobs` lists each job and its last result. `POST /jobs/:name/run` runs a job now. With `?background=true` (the app's "Lancer maintenant" button) it answers 202 at once, and the outcome becomes an unread conversation for the caller; the brief is then not emailed. A run started before the job's time does not replace the planned one.

**Automations written in the app** (`automations` table, at most 20): each one is a job named after its id. At the chosen Paris time and days, Claude follows the instructions with the read-only data tools, and its text is saved as an activity. Each run also starts an **unread conversation** in its author's chat history (same account and `x-visitor-id`), with the instructions as the question: the app shows it as a notification.

| Route | |
|---|---|
| `POST /jobs`, `PUT /jobs/:name`, `DELETE /jobs/:name` | Add, change or delete an automation (`title`, `instructions`, `dailyAt`, `days` from 1 = Monday to 7). Deleting also removes its texts, not its conversations. `POST` takes `x-visitor-id`, like the chat. Built-in jobs can't be deleted |
| `PUT /jobs/:name/schedule` | Move a built-in job: `dailyAt` and `days`, or `every` (minutes, 5 at least) for one that repeats |
| `PUT /jobs/:name/enabled` | Turn any job on or off, built-in ones included |
| `GET /jobs/:name/reports/:date` | The text a job wrote that day (automations and the morning brief). `GET /jobs` gives the days in `reportDays` |

**Without Claude:** drafts and the brief fall back to plain text. Deadline extraction waits until Claude is available, and no message is lost. Automations written in the app need Claude: without it the run is marked as failed.

---

## 8. AI: chat and MCP server

The chat and the MCP server share **the same 13 read-only data tools** (`apps/api/src/modules/mcp/tools.ts`):

`search` · `fetch` · `get_dashboard` · `list_upcoming_renewals` · `list_lost_contracts` · `get_contract` · `get_client` · `list_inbox` · `list_emails` · `get_email` · `get_schedule` · `list_tasks` · `list_documents`

**In-app chat:**

- **Endpoints:** `POST /ai/chat` and `GET /ai/status`.
- **How it answers:** Claude calls the tools as needed, then answers from real figures.
- **Response:** it includes `toolCalls`, so the app can show what each answer is based on.
- **Format:** answers are Markdown, plus fenced blocks the app draws: `chart`, `kpis`, `contrats`, `timeline`, `email` and `suites` (follow-up questions). Their format is in `apps/api/src/modules/ai/chat.prompt.ts`.
- **Emails:** an `email` block becomes an editable form in the chat. `/ai/conversations/:id/emails` saves the draft, sends it or schedules it, always on a user's click. One draft can only leave once.
- **Who receives them:** only `@louha.fr` and `EMAIL_LIVE_RECIPIENTS`. Any other recipient is replaced by `demo@louha.fr`, because the client data is synthetic and the app has no login.
- **History:** `/ai/conversations` lists, starts, continues, renames and deletes saved conversations. They're private to each user and, when the `x-visitor-id` header is sent, to that visitor (the app has no login, so it sends one id per browser), and the last 40 messages are sent to Claude as context. Each one has `automationId` and `unread`; `PUT /ai/conversations/:id/read` marks it as read.

**MCP server:**

- **Address:** `https://api.louha.fr/mcp`, for Claude or ChatGPT custom connectors.
- **Sign-in:** OAuth 2.1 with PKCE and dynamic client registration.
- **Who can sign in:** users sign in with a 6-digit code sent by email, and only addresses in `MCP_ALLOWED_EMAILS` are accepted.
- **Token separation:** MCP tokens only work on `/mcp`, and app tokens don't work there.

To connect:

- **Claude:** Settings → Connectors → Add custom connector → `https://api.louha.fr/mcp`.
- **ChatGPT:** Settings → Apps & Connectors → Advanced → turn on Developer mode, then create a connector with OAuth.

---

## 9. Configuration

Server settings go in the root `.env` (production) or `apps/api/.env` (local `bun run dev`). Full list with comments: `.env.example`.

| Setting | Required | Purpose |
|---|---|---|
| `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB` | yes | Database |
| `JWT_SECRET` (at least 32 characters) | yes | App logins and MCP tokens |
| `CORS_ORIGIN` | no (`https://louha.fr`) | Frontend origin |
| `RESEND_API_KEY` | for email | Receiving, sending, MCP codes |
| `RESEND_WEBHOOK_SECRET` | no | Instant delivery (otherwise the 60-second sync) |
| `EMAIL_FROM` | no (`Louha <contact@louha.fr>`) | Sender |
| `EMAIL_LIVE_RECIPIENTS` | no | Addresses or `@domains` the chat's emails really reach (`*` = everyone) |
| `ANTHROPIC_API_KEY` | for AI | Chat, jobs, deadline extraction |
| `MCP_ALLOWED_EMAILS` | for MCP | Who may sign in |
| `JOBS_ENABLED`, `BRIEF_RECIPIENTS` | no | Scheduled jobs, brief recipients |
| `MS_TENANT_ID`, `MS_CLIENT_ID`, `MS_CLIENT_SECRET`, `TEAMS_TEAM_IDS` | no | Real Teams sync (simulation otherwise) |
| `READ_ONLY_IMPORT`, `REFERENCE_DATE` | no | Imported data read-only; the data's "today" (`2026-12-01`) |

---

## 10. Open items

- **Anthropic credits:** the API key's account has no credits, so the chat, the AI wording in the jobs and deadline extraction can't run until some are added.
- **Teams:** it runs in simulation until a Microsoft 365 tenant is connected. That may also need Microsoft to approve reading message content (`ChannelMessage.Read.All`).
- **Production email links:** the production database predates the improved email linking (by sender domain), so about 1,800 more inbound emails could be linked there with a targeted update.
- **Hardening:** no rate limiting yet on login or on MCP code requests, and no automatic database backup.
- **Pricing method:** comparing each lost client to the cheapest plan at 2026 list price finds 127 of 223 clients cheaper with a contract. Comparing to the old contract's price finds 29. The app has to pick one.
