import { eq } from "drizzle-orm";
import { db } from "./client";
import { userAssumptions } from "./schema";
import type {
  UserAssumptions,
  UserAssumptionsRepository,
} from "@/server/domain/retirement";

function toDomain(row: typeof userAssumptions.$inferSelect): UserAssumptions {
  return {
    userId: row.userId,
    currentAge: row.currentAge,
    retirementAge: row.retirementAge,
    expectedAnnualReturnBps: row.expectedAnnualReturnBps,
    inflationBps: row.inflationBps,
    withdrawalRateBps: row.withdrawalRateBps,
    annualExpensesOverride: row.annualExpensesOverride,
  };
}

export class DrizzleUserAssumptionsRepository implements UserAssumptionsRepository {
  async find(userId: string): Promise<UserAssumptions | null> {
    const rows = await db
      .select()
      .from(userAssumptions)
      .where(eq(userAssumptions.userId, userId))
      .limit(1);
    return rows[0] ? toDomain(rows[0]) : null;
  }

  async upsert(input: UserAssumptions): Promise<UserAssumptions> {
    const [row] = await db
      .insert(userAssumptions)
      .values({
        userId: input.userId,
        currentAge: input.currentAge,
        retirementAge: input.retirementAge,
        expectedAnnualReturnBps: input.expectedAnnualReturnBps,
        inflationBps: input.inflationBps,
        withdrawalRateBps: input.withdrawalRateBps,
        annualExpensesOverride: input.annualExpensesOverride,
      })
      .onConflictDoUpdate({
        target: userAssumptions.userId,
        set: {
          currentAge: input.currentAge,
          retirementAge: input.retirementAge,
          expectedAnnualReturnBps: input.expectedAnnualReturnBps,
          inflationBps: input.inflationBps,
          withdrawalRateBps: input.withdrawalRateBps,
          annualExpensesOverride: input.annualExpensesOverride,
          updatedAt: new Date(),
        },
      })
      .returning();
    return toDomain(row);
  }
}
