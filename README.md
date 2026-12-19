# Louha

**The contract guardian of Brévane Froid & Cuisine**, a refrigeration and professional kitchen
maintenance company in Paris and Lyon. Built for the Kaoly hackathon (December 2026).

Maintenance contracts stop unless the client signs a renewal proposal, and those proposals are often
never sent. Louha finds the contracts about to be lost, prepares the proposals, and helps the team
follow up in time.

- App: [louha.fr](https://louha.fr) (no login)
- API: [api.louha.fr/docs](https://api.louha.fr/docs)

## What it does

| Screen | Purpose |
|---|---|
| **Tableau de bord** | The state of the contracts at a glance |
| **Boîte de réception** | Client emails, linked to their client and contract |
| **Échéances** | Contracts about to end, with a recommended plan, a price and a ready-to-send proposal |
| **Modèles de mails** | The company's email templates |
| **Clients** | Each client's contracts, machines and visits |
| **Analytique** | Charts on the activity |
| **Automatisations** | Work that runs by itself, on a calendar |
| **Assistant** | A chat that answers from the company's data, with charts, tables and email drafts |

**Automations** run at a chosen time, or at once with « Lancer maintenant ». Three are built in:
renewal drafts, reading new messages for deadlines, and the morning brief. The team can add its own by
writing what it wants ("Give me a summary of the day"): each answer arrives as a notification that
opens a conversation in the assistant.

**Nothing is sent to a client without a person validating it.** Automations only write texts, drafts
and tasks.

The same data is available in Claude and ChatGPT through an MCP server, `https://api.louha.fr/mcp`.

## How it is built

```
apps/app   Next.js, React, Tailwind CSS       → louha.fr       (port 3002)
apps/api   Elysia on Bun, TypeORM             → api.louha.fr   (port 8082)
           PostgreSQL 18
```

```mermaid
flowchart TB
  team(["Brévane team"]) --> app["apps/app<br/>Next.js · louha.fr"]
  assistants(["Claude, ChatGPT"])

  subgraph api["apps/api · Elysia on Bun · api.louha.fr"]
    messages["Messages<br/>emails in and out, Teams"]
    jobs["Automations<br/>(scheduled)"]
    ai["AI<br/>chat and drafts"]
    tools["Read-only<br/>data tools"]
    brain["Brain<br/>renewals, risks, prices"]
    mcp["MCP server<br/>/mcp"]

    mcp --> tools
    ai --> tools
    jobs --> ai
    jobs --> brain
    tools --> brain
  end

  app -->|"relays every call<br/>with a server-side key"| api
  assistants -->|OAuth| mcp

  ai --> claude["Claude API"]
  brain --> db[("PostgreSQL 18<br/>imported data + app state")]
  messages --> db
  messages <--> resend["Resend"]
  messages --> teams["Microsoft Teams<br/>(simulated for now)"]
```

The browser only talks to the Next.js server, which relays its calls to the API with a key that never
leaves the server. The brain computes every contract figure (due dates, risks, the cost of each plan)
from the data, never from hardcoded values. Claude reads the data through read-only tools, shared by
the chat, the automations and the MCP server. Emails go through Resend.

## Run it locally

You need [Bun](https://bun.sh) 1.5 or later, and Docker.

```sh
bun install

# 1. Settings: use the same JWT_SECRET in the last two (openssl rand -hex 32)
cp .env.example .env
cp apps/api/.env.example apps/api/.env
cp apps/app/.env.example apps/app/.env

# 2. Database (its port is POSTGRES_PORT in .env; DATABASE_URL in apps/api/.env must match)
bun run db:up

# 3. API on http://localhost:8082. It creates the tables when it starts.
bun run dev:api

# 4. In another terminal: the first admin, needed because the app acts as that account
cd apps/api && bun run user:create-admin you@example.com "Your Name" && cd ../..

# 5. App on http://localhost:3002
bun run dev:app
```

**Data:** the organizers' exports go in `data/data`, which is not committed. Load them once with
`bun run db:import`. Without them, the app starts empty.

**Optional settings:** `ANTHROPIC_API_KEY` turns on the assistant and the automations' AI,
`RESEND_API_KEY` turns on email. Every setting is explained in [`.env.example`](./.env.example).

## Check your changes

```sh
bun run lint
bun run typecheck
(cd apps/api && bun test)
(cd apps/app && node --test $(find components lib -name '*.test.mjs'))
```

## Deploy

On the server, in the repository folder:

```sh
git pull
docker compose -f docker-compose.prod.yml up -d --build
```

Database migrations run when the API starts. Production settings are in the `.env` at the root.

## Good to know

- **The data is synthetic.** It stops on 1 December 2026, which is "today" for contracts and renewals
  (`REFERENCE_DATE`).
- **Microsoft Teams is simulated** until a Microsoft 365 tenant is connected.
- **Emails sent by Louha** (renewal proposals and emails written in the chat) only reach our own domain
  and the addresses in `EMAIL_LIVE_RECIPIENTS`. The others go to the `demo@` mailbox of our domain.

## More documentation

- [`SUMMARY_API.md`](./SUMMARY_API.md): the API in detail (data, routes, jobs, AI, MCP, settings)
- [`AGENTS.md`](./AGENTS.md): rules and conventions for working on the code
