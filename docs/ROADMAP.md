# AurumOS Roadmap

Each phase ships a working, deployed increment — never a big-bang release.
Phases are ordered so that later modules (tax, retirement, home-buying) sit
on top of data the earlier phases already collect, instead of every module
inventing its own storage.

## Phase 0 — Foundation ✅ done
Next.js 15 + TS + Tailwind + shadcn/ui scaffold. Design tokens (color, type,
spacing, motion). Drizzle + Postgres schema for `users`, `accounts`,
`account_snapshots`, `transactions`, `categories`. Docker Compose for local
Postgres. Auth.js (single-user login). App shell: nav rail, command palette,
empty dashboard route. CI (lint + typecheck + test on push). No AI yet.
*Exit criteria: `npm run dev` boots, you can log in, and add an account.*

## Phase 1 — Net Worth + Accounts (MVP core) ✅ done
Full accounts module (cash, bank, MF, stocks, gold, EPF, NPS, PPF, real
estate, crypto, loans, credit cards) with manual entry. Daily snapshot job
(`/api/cron/snapshot-accounts`, scheduled via `vercel.json`, secured by
`CRON_SECRET`; also triggered on every add/archive so the chart never sits
empty waiting for the next cron tick). Net worth dashboard: total,
allocation donut, historical trend area chart, month-over-month change.
This is the first genuinely useful version of the product — everything
else is analysis on top of this data.
*Exit criteria: add a few accounts of different types, dashboard shows a
correctly-signed net worth (liabilities subtract), an allocation chart,
and — once there's 2+ days of snapshots — a trend line.*

## Phase 2 — Income + Expenses + Cash Flow ✅ done
Transaction entry (signed amount: positive = income, negative = expense),
default category taxonomy (seeded on registration), rule-based
auto-categorization by keyword, income sources with monthly/annual
forecast, 6-month cash flow chart, expense-by-category donut, savings rate,
and a documented financial-health-score rubric (40/30/30 split across
savings rate, emergency fund months, debt-to-income — see
`domain/cash-flow.ts`). All three feed the main dashboard's placeholder
KPIs with real numbers once income/expense data exists.
*Exit criteria: add an income source and log an expense, dashboard shows
real savings rate, health score, and emergency-fund months instead of
"coming soon."*

## Phase 3 — Investments ✅ done
Holdings tracking (fractional units, avg cost, manually-updated NAV) with
per-holding CAGR and unrealized gain, a real Newton-Raphson XIRR solver at
the portfolio level (verified against known cashflow scenarios), target
allocation by asset class with buy/sell/hold rebalancing suggestions, and
a static risk-level badge (documented simplification, not a real risk
model). Market data is manual-entry only — the `HoldingRepository`
interface is the seam for a live price feed later.
*Exit criteria: add two holdings with different purchase dates/returns,
see correct XIRR, CAGR, and gain%, and a rebalancing suggestion once a
target is set.*

## Phase 4 — Goals + Retirement (FIRE) + Insurance ✅ done
Goal planner with deterministic projection (on-track boolean + required
monthly contribution — no fabricated probability, Monte Carlo explicitly
deferred per the original plan). FIRE/Lean/Fat/Coast calculators plus a
year-by-year corpus projection chart referencing the FIRE number.
Insurance policies with AES-256-GCM-encrypted policy numbers (masked
server-side before anything reaches the client) and a rule-of-thumb
coverage-gap card (10x income for term, tiered by dependents for health).
Shared time-value-of-money math (`domain/finance-math.ts`) verified
against hand-computed annuity examples, used by both goals and retirement.
*Exit criteria: save retirement assumptions, see Lean/Standard/Fat/Coast
FIRE numbers and a corpus chart; add a goal and see on-track vs. behind;
add a policy and confirm the policy number never appears in plaintext on
the page.*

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
