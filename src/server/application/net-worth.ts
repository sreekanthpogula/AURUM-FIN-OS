import type { AccountRepository } from "@/server/domain/account";
import type { SnapshotRepository } from "@/server/domain/snapshot";
import {
  buildNetWorthHistory,
  calculateChangeOverDays,
  type NetWorthChange,
  type NetWorthHistoryPoint,
} from "@/server/domain/net-worth";

export interface NetWorthHistoryResult {
  history: NetWorthHistoryPoint[];
  monthChange: NetWorthChange | null;
  yearChange: NetWorthChange | null;
}

export class NetWorthService {
  constructor(
    private readonly accounts: AccountRepository,
    private readonly snapshots: SnapshotRepository,
  ) {}

  /** Records today's balance for every active account a user holds. */
  async snapshotToday(userId: string): Promise<void> {
    const accounts = await this.accounts.findByUser(userId);
    await Promise.all(
      accounts
        .filter((account) => !account.isArchived)
        .map((account) =>
          this.snapshots.upsertToday(account.id, account.currentBalance),
        ),
    );
  }

  /** For the daily cron only — snapshots every active account, all users. */
  async snapshotAllActiveAccounts(): Promise<number> {
    const accounts = await this.accounts.findAllActive();
    await Promise.all(
      accounts.map((account) =>
        this.snapshots.upsertToday(account.id, account.currentBalance),
      ),
    );
    return accounts.length;
  }

  async getHistory(userId: string): Promise<NetWorthHistoryResult> {
    const rows = await this.snapshots.listForUser(userId);
    const history = buildNetWorthHistory(rows);
    return {
      history,
      monthChange: calculateChangeOverDays(history, 30),
      yearChange: calculateChangeOverDays(history, 365),
    };
  }
}
