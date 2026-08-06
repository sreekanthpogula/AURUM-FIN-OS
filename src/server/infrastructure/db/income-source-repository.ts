import { and, eq } from "drizzle-orm";
import { db } from "./client";
import { incomeSources } from "./schema";
import type {
  IncomeSource,
  IncomeSourceRepository,
  NewIncomeSourceInput,
} from "@/server/domain/income";

function toDomain(row: typeof incomeSources.$inferSelect): IncomeSource {
  return {
    id: row.id,
    userId: row.userId,
    name: row.name,
    type: row.type,
    amount: row.amount,
    frequency: row.frequency,
    startDate: row.startDate,
    isActive: row.isActive,
  };
}

export class DrizzleIncomeSourceRepository implements IncomeSourceRepository {
  async findByUser(userId: string): Promise<IncomeSource[]> {
    const rows = await db
      .select()
      .from(incomeSources)
      .where(eq(incomeSources.userId, userId));
    return rows.map(toDomain);
  }

  async create(input: NewIncomeSourceInput): Promise<IncomeSource> {
    const [row] = await db
      .insert(incomeSources)
      .values({
        userId: input.userId,
        name: input.name,
        type: input.type,
        amount: input.amount,
        frequency: input.frequency,
        startDate: input.startDate,
      })
      .returning();
    return toDomain(row);
  }

  async setActive(id: string, userId: string, isActive: boolean): Promise<void> {
    await db
      .update(incomeSources)
      .set({ isActive })
      .where(and(eq(incomeSources.id, id), eq(incomeSources.userId, userId)));
  }
}
