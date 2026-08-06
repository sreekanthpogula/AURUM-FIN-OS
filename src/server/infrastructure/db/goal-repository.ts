import { and, eq } from "drizzle-orm";
import { db } from "./client";
import { goals } from "./schema";
import type { Goal, GoalRepository, NewGoalInput } from "@/server/domain/goal";

function toDomain(row: typeof goals.$inferSelect): Goal {
  return {
    id: row.id,
    userId: row.userId,
    name: row.name,
    targetAmount: row.targetAmount,
    currentAmount: row.currentAmount,
    targetDate: row.targetDate,
    monthlyContribution: row.monthlyContribution,
    expectedAnnualReturnBps: row.expectedAnnualReturnBps,
  };
}

export class DrizzleGoalRepository implements GoalRepository {
  async findByUser(userId: string): Promise<Goal[]> {
    const rows = await db.select().from(goals).where(eq(goals.userId, userId));
    return rows.map(toDomain);
  }

  async create(input: NewGoalInput): Promise<Goal> {
    const [row] = await db
      .insert(goals)
      .values({
        userId: input.userId,
        name: input.name,
        targetAmount: input.targetAmount,
        currentAmount: input.currentAmount,
        targetDate: input.targetDate,
        monthlyContribution: input.monthlyContribution,
        expectedAnnualReturnBps: input.expectedAnnualReturnBps,
      })
      .returning();
    return toDomain(row);
  }

  async updateProgress(id: string, userId: string, currentAmount: number): Promise<Goal> {
    const [row] = await db
      .update(goals)
      .set({ currentAmount, updatedAt: new Date() })
      .where(and(eq(goals.id, id), eq(goals.userId, userId)))
      .returning();
    if (!row) throw new Error("Goal not found");
    return toDomain(row);
  }

  async delete(id: string, userId: string): Promise<void> {
    await db.delete(goals).where(and(eq(goals.id, id), eq(goals.userId, userId)));
  }
}
