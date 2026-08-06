import type { MinorUnits } from "./money";

/** amount is signed: positive = money in (income), negative = money out (expense). */
export interface Transaction {
  id: string;
  userId: string;
  accountId: string;
  categoryId: string | null;
  amount: MinorUnits;
  description: string | null;
  occurredAt: Date;
}

export interface NewTransactionInput {
  userId: string;
  accountId: string;
  categoryId: string | null;
  amount: MinorUnits;
  description: string | null;
  occurredAt: Date;
}

export interface TransactionRepository {
  findByUser(userId: string, sinceDate?: Date): Promise<Transaction[]>;
  create(input: NewTransactionInput): Promise<Transaction>;
  delete(id: string, userId: string): Promise<void>;
}

export function isIncome(transaction: Pick<Transaction, "amount">): boolean {
  return transaction.amount > 0;
}

export function isExpense(transaction: Pick<Transaction, "amount">): boolean {
  return transaction.amount < 0;
}
