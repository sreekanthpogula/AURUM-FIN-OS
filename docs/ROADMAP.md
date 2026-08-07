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

## Phase 5 — AI Advisor ✅ done
Tool-using chat (Vercel AI SDK, multi-step via `stopWhen: stepCountIs(5)`)
over the domain/application layer built in Phases 1-4: net worth, cash
flow, investments, goals, and retirement summaries, plus a SIP-increase
"what-if" simulator using a closed-form months-to-target solver (verified
against known annuity scenarios).

Provider: Gemini (`GEMINI_API_KEY`, via `@ai-sdk/google`), configured
explicitly in `getAdvisorModel()` rather than relying on the SDK's own
default env var name (`GOOGLE_GENERATIVE_AI_API_KEY`) — this was swapped
in from an initial Anthropic/OpenAI-fallback setup; the provider seam
(`getAdvisorModel()` returning an opaque `LanguageModel`) is what made
that a one-file change.

Document search uses Postgres full-text search (tsvector/GIN), not
pgvector — the local dev Postgres binary doesn't have the extension
installed to verify against, though Neon (production) supports it. The
`DocumentRepository` interface is the seam to swap in real embeddings
later, same pattern as `MarketDataProvider`. Search results are returned
as structured `{text, highlighted}` segments, never raw HTML — rendering
ts_headline's output via `dangerouslySetInnerHTML` on arbitrary
user-pasted content would be a stored-XSS footgun even in a single-user app.

*Exit criteria: ask the AI advisor "what's my net worth" and it calls the
real tool rather than guessing; upload a document and search finds it.*

## Phase 6 — Home Buying + Child Planning + Tax ✅ done
Home affordability, stamp duty, EMI (verified against a well-known
reference value), and a month-by-month rent-vs-buy simulation (verified
directionally with deliberately buy-favoring and rent-favoring scenarios).
Child education fund projector — inflation-adjusts the target and reuses
the same TVM math as goals/retirement, with a "Save as Goal" action that
creates a real, trackable Goal instead of being a one-off dead-end
calculation. Tax: FY2025-26 old-vs-new-regime comparison, 80C/80D room,
equity capital gains, advance tax schedule — verified against hand-computed
reference values, with a clearly documented simplification (no marginal
relief near the 87A rebate cliff) and an on-screen disclaimer that tax law
changes every Union Budget.

All three are pure client-side calculators (no persistence) except the
Goals hand-off — deliberately, since none of them need server round-trips
to be useful, and it avoids inventing new tables for data that's really
just calculator inputs.

*Exit criteria: every number above matches a hand-computed reference value
(see commit history for the actual verification scripts) — this wasn't
just "does it render," it's "is the math right."*

## Phase 7 — Polish, Integrations, Hardening ✅ done (with one deliberate exception)
Mobile navigation (a real gap closed, not a planned feature: the nav rail
was `hidden md:flex`, so phone-width users had no way to navigate at all
until this phase added a hamburger + slide-out sheet). Deterministic
notification center (policy expiring within 30 days, goals behind
schedule, low emergency fund, off-track retirement) — built from data that
already exists, not fabricated; advance-tax-due alerts were deliberately
left out because the Tax calculator has no persisted state to check a due
date against. Encrypted data export (plain JSON, or AES-256-GCM with a
user passphrase via scrypt — verified to round-trip and to reject a wrong
passphrase before shipping). Accessibility pass that found and fixed two
real bugs: a missing `aria-label` on the chat send button, and every
`NumberField` across the three new Phase 6 calculators missing
`htmlFor`/`id` association between `<Label>` and `<Input>` — not just a
"looks fine" pass. Keyboard shortcuts (single-letter quick-nav + a `?`
help dialog).

**Not built: bank/broker read-only sync.** This needs real API
credentials/partnership access (India's Account Aggregator framework, or
broker APIs like Kite Connect) that don't exist in this environment.
Building a fake integration would violate the same "verify, don't guess"
standard the rest of this project was held to — the honest move is to
name the gap rather than ship something that looks connected but isn't.
`HoldingRepository` and `AccountRepository` are already the right seams
for this when real credentials exist.

*Exit criteria: resize to a phone viewport and navigate via the hamburger
menu; add a policy expiring in 5 days and see it in the notification bell;
download an encrypted export and confirm it's binary, not JSON.*

---

Each phase's "exit criteria" should be a thing you can actually use, not a
percentage of a spec. If a phase starts sprawling past its module boundary,
that's the signal to close it and start the next one rather than keep
expanding scope in place.
