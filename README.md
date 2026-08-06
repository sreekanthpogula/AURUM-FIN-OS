# AurumOS

Your personal wealth operating system. Net worth, investments, goals,
retirement, tax, and an AI advisor for your entire financial life —
architecture in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), the phased
build plan in [docs/ROADMAP.md](docs/ROADMAP.md).

## Stack

Next.js 15 (App Router) · TypeScript · Tailwind + shadcn/ui · Drizzle ORM +
PostgreSQL · Auth.js · Vercel AI SDK (Anthropic). One deployable, ships on
Vercel — see docs/ARCHITECTURE.md §1 for why there's no separate backend
service.

## Local setup

1. **Database** — either:
   - Docker: `docker compose up -d`, or
   - a free [Neon](https://neon.tech) Postgres branch (works identically,
     no local install needed)
2. **Environment**: `cp .env.example .env` and fill in `DATABASE_URL`. Generate
   `AUTH_SECRET` and `ENCRYPTION_KEY` the same way:
   `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`.
   `ANTHROPIC_API_KEY`, `CRON_SECRET`, and `ENCRYPTION_KEY` are all
   optional for local dev — each feature they gate (AI advisor, daily
   snapshot cron, insurance policy numbers) degrades to a clear "not
   configured" message instead of erroring.
3. **Install & migrate**:
   ```bash
   npm install
   npx drizzle-kit migrate
   ```
4. **Run**: `npm run dev` → [http://localhost:3000](http://localhost:3000).
   You'll be redirected to `/login`; register an account, then add your
   first account on the Net Worth page to see the dashboard populate.

## Scripts

- `npm run dev` — dev server
- `npm run build` / `npm run start` — production build/serve
- `npm run lint` — ESLint
- `npx tsc --noEmit` — typecheck
- `npx drizzle-kit generate` — generate a migration after changing
  `src/server/infrastructure/db/schema.ts`
- `npx drizzle-kit migrate` — apply pending migrations

## Project layout

Clean Architecture — see docs/ARCHITECTURE.md §2 for the full rationale:

```
src/
  app/                     # presentation — routes, layouts
  components/              # design-system + feature components
  server/
    domain/                # pure business logic, zero framework imports
    application/           # use cases orchestrating domain + repositories
    infrastructure/        # Drizzle repositories, AI provider adapters, auth
```
