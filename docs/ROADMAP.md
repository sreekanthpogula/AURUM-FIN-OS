# AurumOS Roadmap

Each phase ships a working, deployed increment — never a big-bang release.
Phases are ordered so that later modules (tax, retirement, home-buying) sit
on top of data the earlier phases already collect, instead of every module
inventing its own storage.

## Phase 0 — Foundation (this session)
Next.js 15 + TS + Tailwind + shadcn/ui scaffold. Design tokens (color, type,
spacing, motion). Drizzle + Postgres schema for `users`, `accounts`,
`account_snapshots`, `transactions`, `categories`. Docker Compose for local
Postgres. Auth.js (single-user login). App shell: nav rail, command palette,
empty dashboard route. CI (lint + typecheck + test on push). No AI yet.
*Exit criteria: `npm run dev` boots, you can log in, and add an account.*

## Phase 1 — Net Worth + Accounts (MVP core)
Full accounts module (cash, bank, MF, stocks, gold, EPF, NPS, PPF, real
estate, crypto, loans, credit cards) with manual entry. Daily snapshot job
(Vercel Cron). Net worth dashboard: total, allocation chart, historical
trend, month/year change. This is the first genuinely useful version of the
product — everything else is analysis on top of this data.

## Phase 2 — Income + Expenses + Cash Flow
Transaction entry (manual first; CSV import next), category taxonomy,
auto-categorization (rule-based first, ML-assisted later), income sources
with yearly forecast, cash flow chart, savings rate KPI, financial health
score (composite of savings rate, emergency fund months, debt-to-income).

## Phase 3 — Investments
Holdings tracking (units, avg cost, current NAV/price) for MF/stocks/ETFs/
gold/bonds. XIRR and CAGR per holding and portfolio-wide. Allocation vs.
target, rebalancing suggestions. Market data adapter (starts with a manual/
CSV price feed, swappable for a live API later — this is exactly what the
`MarketDataProvider` interface in ARCHITECTURE.md §2 is for).

## Phase 4 — Goals + Retirement (FIRE) + Insurance
Goal planner (timeline, monthly contribution, probability of success via
Monte Carlo or deterministic projection — start deterministic, add Monte
Carlo once the deterministic version is trusted). FIRE/Lean/Fat/Coast
calculators. Insurance tracking + coverage-gap recommendation (rule-based:
compare cover to income multiple + dependents).

## Phase 5 — AI Advisor
Tool-using chat (Vercel AI SDK) over the domain calculators built in Phases
1–4: spending analysis, cash flow prediction, SIP-increase simulation,
monthly summary, tax-saving suggestions, rebalancing narration. RAG over
uploaded statements/documents (pgvector) for "explain this" and document
search. This phase is placed after the calculators exist on purpose — an AI
advisor with nothing real to compute over is a chatbot, not an advisor.

## Phase 6 — Home Buying + Child Planning + Tax
Home affordability/rent-vs-buy/EMI/stamp-duty calculators. Child education
fund projector (inflation-adjusted). Old vs. new tax regime comparison,
80C/80D optimizer, capital gains tracking, advance tax reminders. These are
deterministic domain calculators (§2) consuming the same core data — no new
architecture, just new `domain/` modules and `app/` routes.

## Phase 7 — Polish, Integrations, Hardening
Bank/broker read-only sync (Account Aggregator / broker APIs) to replace
manual entry where available. Encrypted backups/export. Column-level
encryption for sensitive fields. Accessibility audit (WCAG AA), keyboard
shortcut pass, mobile-responsive dashboard, notification center.

---

Each phase's "exit criteria" should be a thing you can actually use, not a
percentage of a spec. If a phase starts sprawling past its module boundary,
that's the signal to close it and start the next one rather than keep
expanding scope in place.
