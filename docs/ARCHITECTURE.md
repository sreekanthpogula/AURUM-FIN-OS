# AurumOS Architecture

## 0. Context

AurumOS is a personal wealth operating system for a single primary user (Indian
salaried professional). This is a greenfield build — the repository contained
no application code prior to this document. There is nothing to migrate; the
architecture below is the target from day one, not a refactor plan.

## 1. Deployment shape

Single deployable: a Next.js 15 (App Router) application, deployed on Vercel.
No separate backend service.

- **Compute**: Vercel serverless + edge functions (Route Handlers, Server
  Actions, React Server Components).
- **Database**: PostgreSQL. Neon in production (serverless driver, scales to
  zero, branchable for previews). Local Postgres via Docker Compose for dev —
  same engine, so no local/prod drift.
- **Background/scheduled work**: Vercel Cron (daily net worth snapshot,
  EOD price refresh, monthly AI summary) calling internal Route Handlers.
  No Celery/Redis — nothing in this product needs a persistent worker process;
  everything is a bounded job that fits a serverless function's timeout.
- **AI**: Vercel AI SDK, provider-abstracted behind `getAdvisorModel()`
  (currently Gemini via `GEMINI_API_KEY` — see §4), streamed to the client
  over the same request/response cycle.
- **Auth**: Auth.js (NextAuth v5), credentials + optional OAuth, session in
  Postgres via the Drizzle adapter.

This is a deliberate deviation from the originally sketched Python stack
(FastAPI/SQLAlchemy/Celery/PydanticAI/LangGraph): those require an always-on
process, which Vercel does not run. One language (TypeScript) and one
deployable is a better decade-long bet than a split Next.js+FastAPI system
that needs a second host (Railway/Fly/VPS) kept alive, patched, and paid for
indefinitely — and this app's actual workloads (CRUD, calculators, AI chat,
scheduled snapshots) don't need Python's ML ecosystem to do well.

## 2. Layering

Clean Architecture, enforced by directory + lint boundary (`eslint-plugin-boundaries`
rule added in Phase 0), not just convention:

```
src/
  app/                    # Presentation — routes, layouts, RSC pages, client components
  components/             # Presentation — design-system + feature components (no business logic)
  server/
    application/          # Application — use cases / orchestration (e.g. addAccount, recomputeNetWorth)
    domain/                # Domain — pure TS, zero imports from db/next/react. Entities, value
                           #   objects, calculators (XIRR, CAGR, FIRE number, tax, EMI, rent-vs-buy)
    infrastructure/
      db/                  # Drizzle schema + repositories implementing domain repository interfaces
      ai/                  # Provider adapter (Gemini today) behind getAdvisorModel(), plus the tool registry
      market-data/         # Price/NAV fetchers behind a MarketDataProvider interface
      auth/                # Auth.js config + adapters
  lib/                     # Cross-cutting: env validation, logging, error types
```

Dependency rule: `domain` depends on nothing in this tree. `application`
depends only on `domain` (and infrastructure *interfaces*, defined in
`domain`, implemented in `infrastructure`). `app/` (presentation) depends on
`application`, never reaches into `infrastructure/db` directly. This is what
makes the tax engine, XIRR calculator, FIRE projector, etc. unit-testable
with zero mocking and portable if the DB or framework ever changes.

Patterns used, and where:

- **Repository pattern** — every domain aggregate (Account, Transaction, Goal,
  InsurancePolicy) gets a repository interface in `domain/`, implemented in
  `infrastructure/db/`.
- **Strategy pattern** — tax regime calculation (old vs. new regime), FIRE
  variant (Lean/Fat/Coast), rebalancing strategy.
- **Adapter pattern** — `getAdvisorModel()`, `MarketDataProvider` — swap
  Gemini for another provider or a local model, or one price feed for another, without
  touching callers.
- **Command pattern** — mutating use cases (`AddTransactionCommand`,
  `RecomputeNetWorthCommand`) are explicit objects, giving a natural seam for
  audit logging (§5) and future undo/redo.
- CQRS is *not* introduced at this scale — a single Postgres instance with
  well-indexed read queries is sufficient; a separate read model would be
  premature complexity for a single-user app.

## 3. Data model (core, Phase 0–2 scope)

```
users, accounts (type: cash|bank|mf|stock|gold|epf|nps|ppf|real_estate|
  crypto|loan|credit_card), account_snapshots (daily balance, for history),
transactions (account_id, category, amount, date, source: manual|import),
categories, goals (type, target_amount, target_date), insurance_policies,
income_sources, holdings (for MF/stock: units, avg_cost, current_nav),
audit_log (actor, action, entity, before/after, timestamp)
```

Later modules (tax, retirement, home-buying, child planning) are computed
views over this core data plus user-entered assumptions (income growth,
inflation, expected returns) — they do not need their own storage beyond a
small `assumptions` table, which keeps the schema from sprawling into one
table per module.

## 4. AI architecture

The AI advisor is a set of **read-only, tool-using** functions over the
domain layer, not a chat wrapper with raw DB access:

- Chat runs through the Vercel AI SDK with a fixed tool registry:
  `getNetWorthSummary`, `getCashFlow`, `getGoalProgress`, `simulateSip`,
  `explainConcept`. Each tool calls an `application`-layer use case — the
  model never sees a connection string or writes to the DB directly.
- Simulations ("if I increase SIP by ₹15,000...") are deterministic domain
  calculators invoked as a tool call, with the LLM narrating the result —
  the number is not hallucinated, it's computed and handed to the model to
  phrase.
- RAG (for "explain this concept" / document search over statements) is
  Phase 5+, backed by pgvector on the same Postgres instance — no separate
  vector DB service to operate.

## 5. Security model

- All financial amounts stored in minor units (paise) as integers — no
  floating point money.
- Secrets (Gemini key, DB URL, Auth secret) via Vercel
  environment variables, never committed; `.env.example` documents required
  vars, `.env*` is gitignored.
- Row-level ownership check on every query (`WHERE user_id = session.user.id`)
  enforced in the repository layer, not left to individual route handlers.
- `audit_log` records every mutating command (what changed, by whom, when) —
  cheap now, invaluable if this ever supports a second user (spouse) or
  advisor read access.
- Sensitive fields (policy numbers, account numbers) encrypted at the column
  level (AES-256-GCM via a KMS-held key) — deferred to the phase that
  introduces those fields, not built speculatively into Phase 0.

## 6. What we are explicitly not building yet

Multi-tenant RBAC, bank/broker live sync, a native mobile app, a plugin SDK.
The original brief mentions decade-long extensibility — the way to earn that
is strict layering (§2) and small vertical slices (see ROADMAP.md), not
building abstractions for integrations that don't exist yet.
