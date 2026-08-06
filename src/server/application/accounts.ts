import type {
  Account,
  AccountRepository,
  NewAccountInput,
} from "@/server/domain/account";
import { calculateNetWorth, type NetWorthSummary } from "@/server/domain/net-worth";

/**
 * Application layer: orchestrates domain logic + repositories.
 * Route handlers call these use cases; they never talk to Drizzle directly.
 */
export class AccountsService {
  constructor(private readonly repo: AccountRepository) {}

  listAccounts(userId: string): Promise<Account[]> {
    return this.repo.findByUser(userId);
  }

  addAccount(input: NewAccountInput): Promise<Account> {
    return this.repo.create(input);
  }

  async updateBalance(
    accountId: string,
    userId: string,
    balance: number,
  ): Promise<Account> {
    return this.repo.updateBalance(accountId, userId, balance);
  }

  archiveAccount(accountId: string, userId: string): Promise<void> {
    return this.repo.archive(accountId, userId);
  }

  async getNetWorthSummary(userId: string): Promise<NetWorthSummary> {
    const accounts = await this.repo.findByUser(userId);
    return calculateNetWorth(accounts);
  }
}
