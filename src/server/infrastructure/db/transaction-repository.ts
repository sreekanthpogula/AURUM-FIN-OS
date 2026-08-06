import { and, eq, gte } from "drizzle-orm";
import { db } from "./client";
import { transactions } from "./schema";
import type {
  NewTransactionInput,
  Transaction,
  TransactionRepository,
} from "@/server/domain/transaction";

function toDomain(row: typeof transactions.$inferSelect): Transaction {
  return {
    id: row.id,
    userId: row.userId,
    accountId: row.accountId,
    categoryId: row.categoryId,
    amount: row.amount,
    description: row.description,
    occurredAt: row.occurredAt,
  };
}

export class DrizzleTransactionRepository implements TransactionRepository {
  async findByUser(userId: string, sinceDate?: Date): Promise<Transaction[]> {
    const rows = await db
      .select()
      .from(transactions)
      .where(
        sinceDate
          ? and(eq(transactions.userId, userId), gte(transactions.occurredAt, sinceDate))
          : eq(transactions.userId, userId),
      )
      .orderBy(transactions.occurredAt);
    return rows.map(toDomain);
  }

  async create(input: NewTransactionInput): Promise<Transaction> {
    const [row] = await db
      .insert(transactions)
      .values({
        userId: input.userId,
        accountId: input.accountId,
        categoryId: input.categoryId,
        amount: input.amount,
        description: input.description,
        occurredAt: input.occurredAt,
      })
      .returning();
    return toDomain(row);
  }

  async delete(id: string, userId: string): Promise<void> {
    await db
      .delete(transactions)
      .where(and(eq(transactions.id, id), eq(transactions.userId, userId)));
  }
}
