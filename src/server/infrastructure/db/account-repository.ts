import { and, eq } from "drizzle-orm";
import { db } from "./client";
import { accounts } from "./schema";
import type {
  Account,
  AccountRepository,
  NewAccountInput,
} from "@/server/domain/account";

function toDomain(row: typeof accounts.$inferSelect): Account {
  return {
    id: row.id,
    userId: row.userId,
    name: row.name,
    type: row.type,
    currentBalance: row.currentBalance,
    institution: row.institution,
    isArchived: row.isArchived,
  };
}

export class DrizzleAccountRepository implements AccountRepository {
  async findByUser(userId: string): Promise<Account[]> {
    const rows = await db
      .select()
      .from(accounts)
      .where(eq(accounts.userId, userId));
    return rows.map(toDomain);
  }

  async findById(id: string, userId: string): Promise<Account | null> {
    const rows = await db
      .select()
      .from(accounts)
      .where(and(eq(accounts.id, id), eq(accounts.userId, userId)))
      .limit(1);
    return rows[0] ? toDomain(rows[0]) : null;
  }

  async create(input: NewAccountInput): Promise<Account> {
    const [row] = await db
      .insert(accounts)
      .values({
        userId: input.userId,
        name: input.name,
        type: input.type,
        currentBalance: input.currentBalance,
        institution: input.institution ?? null,
      })
      .returning();
    return toDomain(row);
  }

  async updateBalance(
    id: string,
    userId: string,
    balance: number,
  ): Promise<Account> {
    const [row] = await db
      .update(accounts)
      .set({ currentBalance: balance, updatedAt: new Date() })
      .where(and(eq(accounts.id, id), eq(accounts.userId, userId)))
      .returning();
    if (!row) throw new Error("Account not found");
    return toDomain(row);
  }

  async archive(id: string, userId: string): Promise<void> {
    await db
      .update(accounts)
      .set({ isArchived: true, updatedAt: new Date() })
      .where(and(eq(accounts.id, id), eq(accounts.userId, userId)));
  }

  async findAllActive(): Promise<Account[]> {
    const rows = await db
      .select()
      .from(accounts)
      .where(eq(accounts.isArchived, false));
    return rows.map(toDomain);
  }
}
