# Northstar CRM

A full-stack CRM workspace built with Next.js App Router, TypeScript, Auth.js, Prisma, and PostgreSQL. It includes permission-scoped customer, deal, and task workflows, persistent calendar events, dashboard analytics, and an optional local Ollama assistant.

## Requirements

- Node.js 20.9 or newer and npm
- Docker Desktop (for the local PostgreSQL service)
- Optional: Ollama and a downloaded model for the assistant

## Run locally

1. Copy `.env.example` to `.env` and set a strong `AUTH_SECRET`. For example, generate one with `openssl rand -base64 32`. Change the seed password before using real data.
2. Start PostgreSQL: `docker compose up -d db`
3. Install dependencies: `npm install`
4. Generate the Prisma client and create the development schema: `npx prisma migrate dev --name init`
5. Populate the development workspace: `npm run db:seed`
6. Start the app: `npm run dev`
7. Sign in using `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` from `.env`.

The seed is idempotent and only creates sample CRM records when the customer table is empty. Keep sample data in development only.

## Local AI assistant

Install Ollama for your operating system, start its local service, and download the configured model:

```bash
ollama pull qwen3:8b
```

Set `OLLAMA_BASE_URL` and `OLLAMA_MODEL` in `.env`. The default URL is `http://localhost:11434`. The assistant sends a bounded CRM snapshot that has already been filtered to the signed-in user's access scope. It does not allow model-generated SQL. Conversations and messages are stored in PostgreSQL. Requests are streamed from Ollama, and the API applies a per-process limit of 20 requests per user per minute.

If Ollama cannot be reached or the model is unavailable, the assistant shows an error and allows retry. You may also start Ollama through Compose with `docker compose --profile ai up -d`; download a model with `docker compose exec ollama ollama pull qwen3:8b`.

## Database and development

- Edit the relational schema in `prisma/schema.prisma`.
- Apply local migrations with `npx prisma migrate dev --name <description>`.
- Deploy committed migrations with `npm run db:deploy`.
- Seed the workspace with `npm run db:seed`.
- Inspect records with `npm run db:studio`.
- Run `npm run typecheck`, `npm run lint`, and `npm run build` before a release.

Roles are `ADMIN`, `MANAGER`, and `SALES_REP`. Admins and managers can view workspace-wide customers, deals, and tasks. Sales reps are restricted to records assigned to them. Customer, deal, task, note, event, and assistant endpoints also check authorization server-side.

## Deployment

The web app can be deployed to Vercel with a hosted PostgreSQL database. Set `DATABASE_URL`, `AUTH_SECRET`, `AUTH_URL`, and the Ollama settings in deployment secrets; run `prisma migrate deploy` during deployment. `OLLAMA_BASE_URL=http://localhost:11434` will **not** work on Vercel because the serverless app cannot reach a developer's local machine. Production AI requires a reachable, authenticated model gateway (for example, a private network service or secured VPN/tunnel) with TLS, access controls, and suitable request limits. Never expose the model service directly to the public internet.

## Current scope

Implemented: credential sign-in/out, bcrypt password storage and change, admin-only team member creation with role assignment, role-aware database access, analytics dashboard, customers with search/status filtering/pagination/CSV, customer detail with deals/tasks/activity/notes, deals with persistent stage movement, task create/edit/filter/complete/delete, monthly calendar with persistent events and CRM milestones, profile and notification/theme preferences, and persisted Ollama chat with bounded CRM context and streamed answers.

Not yet included: email delivery for notification preferences, invitation links, employee assignment controls, drag-and-drop pipeline interaction, calendar week/day views and event editing, profile avatar upload, a cross-module global search, automated migration deployment configuration for a specific hosting provider, and production-grade shared-store AI rate limiting. Dashboard summaries and charts use database-backed values; the revenue chart covers the last six months and sales performance is shown for won deals.
