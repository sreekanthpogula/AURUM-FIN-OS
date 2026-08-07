import { sql } from "drizzle-orm";
import {
  pgTable,
  text,
  timestamp,
  integer,
  uuid,
  pgEnum,
  boolean,
  jsonb,
  date,
  numeric,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";

export const accountTypeEnum = pgEnum("account_type", [
  "cash",
  "bank",
  "mutual_fund",
  "stock",
  "gold",
  "epf",
  "nps",
  "ppf",
  "real_estate",
  "crypto",
  "loan",
  "credit_card",
]);

export const transactionSourceEnum = pgEnum("transaction_source", [
  "manual",
  "import",
]);

export const incomeTypeEnum = pgEnum("income_type", [
  "salary",
  "bonus",
  "rsu",
  "esop",
  "freelance",
  "dividend",
  "rental",
  "interest",
  "other",
]);

export const incomeFrequencyEnum = pgEnum("income_frequency", [
  "monthly",
  "yearly",
  "one_time",
]);

export const insuranceTypeEnum = pgEnum("insurance_type", [
  "health",
  "term",
  "personal_accident",
  "vehicle",
  "home",
]);

export const premiumFrequencyEnum = pgEnum("premium_frequency", [
  "monthly",
  "yearly",
]);

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  name: text("name"),
  passwordHash: text("password_hash"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

/**
 * All monetary amounts across the schema are stored in minor units
 * (paise) as integers — see docs/ARCHITECTURE.md §5. Never use a
 * floating-point column for money.
 */
export const accounts = pgTable("accounts", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  type: accountTypeEnum("type").notNull(),
  currentBalance: integer("current_balance").notNull().default(0),
  institution: text("institution"),
  isArchived: boolean("is_archived").notNull().default(false),
  metadata: jsonb("metadata").$type<Record<string, unknown>>(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

/**
 * One balance snapshot per account per day — powers net worth history/trend.
 * The unique index makes "upsert today's snapshot" idempotent: re-running
 * it (on every account mutation, and once daily via cron) just updates the
 * same row instead of piling up duplicates.
 */
export const accountSnapshots = pgTable(
  "account_snapshots",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    accountId: uuid("account_id")
      .notNull()
      .references(() => accounts.id, { onDelete: "cascade" }),
    balance: integer("balance").notNull(),
    snapshotDate: date("snapshot_date").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("account_snapshots_account_date_idx").on(
      table.accountId,
      table.snapshotDate,
    ),
  ],
);

export const categories = pgTable("categories", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  parentId: uuid("parent_id"),
  icon: text("icon"),
});

/** amount is signed: positive = money in, negative = money out. */
export const transactions = pgTable("transactions", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  accountId: uuid("account_id")
    .notNull()
    .references(() => accounts.id, { onDelete: "cascade" }),
  categoryId: uuid("category_id").references(() => categories.id),
  amount: integer("amount").notNull(),
  description: text("description"),
  occurredAt: timestamp("occurred_at", { withTimezone: true }).notNull(),
  source: transactionSourceEnum("source").notNull().default("manual"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

/**
 * Recurring/forecasted income (salary, rental, etc.) — the assumption
 * driving yearly income forecast and cash-flow projections. Distinct from
 * `transactions`, which is the actual historical ledger.
 */
export const incomeSources = pgTable("income_sources", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  type: incomeTypeEnum("type").notNull(),
  amount: integer("amount").notNull(),
  frequency: incomeFrequencyEnum("frequency").notNull(),
  startDate: date("start_date").notNull(),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

/**
 * units is fractional (mutual fund units, e.g. 123.456) and stored as a
 * numeric string to avoid float rounding on write. avgCostPerUnit /
 * currentNav are per-unit prices in minor units (paise) — multiplying by
 * a fractional `units` is inherently an approximation for display, unlike
 * a ledger balance where every paisa must reconcile (see docs/ARCHITECTURE.md §5).
 */
export const holdings = pgTable("holdings", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  accountId: uuid("account_id")
    .notNull()
    .references(() => accounts.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  units: numeric("units", { precision: 18, scale: 6 }).notNull(),
  avgCostPerUnit: integer("avg_cost_per_unit").notNull(),
  currentNav: integer("current_nav").notNull(),
  purchaseDate: date("purchase_date").notNull(),
  isArchived: boolean("is_archived").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

/** Target allocation percent by asset class (reuses account_type) — powers rebalancing suggestions. */
export const investmentTargets = pgTable(
  "investment_targets",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    assetClass: accountTypeEnum("asset_class").notNull(),
    targetPercent: integer("target_percent").notNull(),
  },
  (table) => [uniqueIndex("investment_targets_user_class_idx").on(table.userId, table.assetClass)],
);

/** currentAmount is manually updated by the user, same pattern as accounts.currentBalance. */
export const goals = pgTable("goals", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  targetAmount: integer("target_amount").notNull(),
  currentAmount: integer("current_amount").notNull().default(0),
  targetDate: date("target_date").notNull(),
  monthlyContribution: integer("monthly_contribution").notNull().default(0),
  expectedAnnualReturnBps: integer("expected_annual_return_bps").notNull().default(800),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

/** One row per user — retirement-planning assumptions. Rates are basis points (integers), not floats. */
export const userAssumptions = pgTable("user_assumptions", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .unique()
    .references(() => users.id, { onDelete: "cascade" }),
  currentAge: integer("current_age").notNull(),
  retirementAge: integer("retirement_age").notNull(),
  expectedAnnualReturnBps: integer("expected_annual_return_bps").notNull().default(800),
  inflationBps: integer("inflation_bps").notNull().default(600),
  withdrawalRateBps: integer("withdrawal_rate_bps").notNull().default(400),
  annualExpensesOverride: integer("annual_expenses_override"),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

/**
 * policyNumber is encrypted at rest (AES-256-GCM) — see
 * src/server/infrastructure/security/encryption.ts and
 * docs/ARCHITECTURE.md §5, which named this as the phase to actually do it.
 */
export const insurancePolicies = pgTable("insurance_policies", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  type: insuranceTypeEnum("type").notNull(),
  provider: text("provider").notNull(),
  coverAmount: integer("cover_amount").notNull(),
  premiumAmount: integer("premium_amount").notNull(),
  premiumFrequency: premiumFrequencyEnum("premium_frequency").notNull(),
  policyNumberEncrypted: text("policy_number_encrypted"),
  expiryDate: date("expiry_date"),
  isArchived: boolean("is_archived").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

/**
 * Uploaded statements/notes for the AI advisor's document search tool.
 * Full-text search (Postgres tsvector/GIN), not vector/semantic search —
 * pgvector isn't available on the local dev Postgres binary to verify
 * against, though it is on Neon (production). Swap the search
 * implementation behind `DocumentRepository` once that's confirmed
 * working end-to-end, same seam pattern as `MarketDataProvider`.
 */
export const documents = pgTable(
  "documents",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    content: text("content").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("documents_content_fts_idx").using(
      "gin",
      sql`to_tsvector('english', ${table.content})`,
    ),
  ],
);

export const auditLog = pgTable("audit_log", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").references(() => users.id),
  action: text("action").notNull(),
  entityType: text("entity_type").notNull(),
  entityId: uuid("entity_id"),
  before: jsonb("before"),
  after: jsonb("after"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});
