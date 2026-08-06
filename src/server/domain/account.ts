import type { MinorUnits } from "./money";

export const ACCOUNT_TYPES = [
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
] as const;

export type AccountType = (typeof ACCOUNT_TYPES)[number];

export const ACCOUNT_TYPE_LABELS: Record<AccountType, string> = {
  cash: "Cash",
  bank: "Bank Account",
  mutual_fund: "Mutual Fund",
  stock: "Stock",
  gold: "Gold",
  epf: "EPF",
  nps: "NPS",
  ppf: "PPF",
  real_estate: "Real Estate",
  crypto: "Crypto",
  loan: "Loan",
  credit_card: "Credit Card",
};

/** Liabilities subtract from net worth; everything else adds. */
export const LIABILITY_ACCOUNT_TYPES: ReadonlySet<AccountType> = new Set([
  "loan",
  "credit_card",
]);

export interface Account {
  id: string;
  userId: string;
  name: string;
  type: AccountType;
  currentBalance: MinorUnits;
  institution: string | null;
  isArchived: boolean;
}

export function isLiability(account: Pick<Account, "type">): boolean {
  return LIABILITY_ACCOUNT_TYPES.has(account.type);
}

export function signedBalance(account: Pick<Account, "type" | "currentBalance">): MinorUnits {
  return isLiability(account) ? -Math.abs(account.currentBalance) : account.currentBalance;
}

export interface NewAccountInput {
  userId: string;
  name: string;
  type: AccountType;
  currentBalance: MinorUnits;
  institution?: string | null;
}

/** Repository interface — implemented in server/infrastructure/db, never imported from there. */
export interface AccountRepository {
  findByUser(userId: string): Promise<Account[]>;
  findById(id: string, userId: string): Promise<Account | null>;
  create(input: NewAccountInput): Promise<Account>;
  updateBalance(id: string, userId: string, balance: MinorUnits): Promise<Account>;
  archive(id: string, userId: string): Promise<void>;
  /** All active accounts across all users — for the daily snapshot cron only. */
  findAllActive(): Promise<Account[]>;
}
