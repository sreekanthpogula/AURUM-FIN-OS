import { eq } from "drizzle-orm";
import { db } from "./client";
import { investmentTargets } from "./schema";
import type {
  InvestmentTarget,
  InvestmentTargetRepository,
} from "@/server/domain/rebalancing";
import type { AccountType } from "@/server/domain/account";

export class DrizzleInvestmentTargetRepository implements InvestmentTargetRepository {
  async findByUser(userId: string): Promise<InvestmentTarget[]> {
    const rows = await db
      .select()
      .from(investmentTargets)
      .where(eq(investmentTargets.userId, userId));
    return rows.map((row) => ({
      assetClass: row.assetClass,
      targetPercent: row.targetPercent,
    }));
  }

  async setTarget(
    userId: string,
    assetClass: AccountType,
    targetPercent: number,
  ): Promise<void> {
    await db
      .insert(investmentTargets)
      .values({ userId, assetClass, targetPercent })
      .onConflictDoUpdate({
        target: [investmentTargets.userId, investmentTargets.assetClass],
        set: { targetPercent },
      });
  }
}
