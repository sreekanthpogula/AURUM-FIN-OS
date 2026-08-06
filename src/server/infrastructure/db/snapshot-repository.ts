import { eq } from "drizzle-orm";
import { db } from "./client";
import { accounts, accountSnapshots } from "./schema";
import type {
  AccountSnapshotRow,
  SnapshotRepository,
} from "@/server/domain/snapshot";

function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

export class DrizzleSnapshotRepository implements SnapshotRepository {
  async upsertToday(accountId: string, balance: number): Promise<void> {
    await db
      .insert(accountSnapshots)
      .values({ accountId, balance, snapshotDate: todayIsoDate() })
      .onConflictDoUpdate({
        target: [accountSnapshots.accountId, accountSnapshots.snapshotDate],
        set: { balance },
      });
  }

  async listForUser(userId: string): Promise<AccountSnapshotRow[]> {
    const rows = await db
      .select({
        accountId: accountSnapshots.accountId,
        accountType: accounts.type,
        balance: accountSnapshots.balance,
        date: accountSnapshots.snapshotDate,
      })
      .from(accountSnapshots)
      .innerJoin(accounts, eq(accountSnapshots.accountId, accounts.id))
      .where(eq(accounts.userId, userId))
      .orderBy(accountSnapshots.snapshotDate);

    return rows;
  }
}
