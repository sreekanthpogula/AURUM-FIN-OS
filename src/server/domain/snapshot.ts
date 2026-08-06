import type { AccountType } from "./account";
import type { MinorUnits } from "./money";

/** A single account's balance on a single day, as stored. */
export interface AccountSnapshotRow {
  accountId: string;
  accountType: AccountType;
  balance: MinorUnits;
  /** ISO date string (YYYY-MM-DD), not a timestamp — day granularity only. */
  date: string;
}

/** Repository interface — implemented in server/infrastructure/db. */
export interface SnapshotRepository {
  /** Idempotent: re-running for the same account + day updates, not duplicates. */
  upsertToday(accountId: string, balance: MinorUnits): Promise<void>;
  listForUser(userId: string): Promise<AccountSnapshotRow[]>;
}
