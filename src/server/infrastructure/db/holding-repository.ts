import { and, eq } from "drizzle-orm";
import { db } from "./client";
import { accounts, holdings } from "./schema";
import type {
  Holding,
  HoldingRepository,
  NewHoldingInput,
} from "@/server/domain/holding";

function toDomain(
  row: typeof holdings.$inferSelect,
  accountType: typeof accounts.$inferSelect.type,
): Holding {
  return {
    id: row.id,
    userId: row.userId,
    accountId: row.accountId,
    accountType,
    name: row.name,
    units: Number(row.units),
    avgCostPerUnit: row.avgCostPerUnit,
    currentNav: row.currentNav,
    purchaseDate: row.purchaseDate,
    isArchived: row.isArchived,
  };
}

export class DrizzleHoldingRepository implements HoldingRepository {
  async findByUser(userId: string): Promise<Holding[]> {
    const rows = await db
      .select({ holding: holdings, accountType: accounts.type })
      .from(holdings)
      .innerJoin(accounts, eq(holdings.accountId, accounts.id))
      .where(eq(holdings.userId, userId));
    return rows.map((row) => toDomain(row.holding, row.accountType));
  }

  async create(input: NewHoldingInput): Promise<Holding> {
    const [row] = await db
      .insert(holdings)
      .values({
        userId: input.userId,
        accountId: input.accountId,
        name: input.name,
        units: String(input.units),
        avgCostPerUnit: input.avgCostPerUnit,
        currentNav: input.currentNav,
        purchaseDate: input.purchaseDate,
      })
      .returning();

    const [account] = await db
      .select({ type: accounts.type })
      .from(accounts)
      .where(eq(accounts.id, input.accountId))
      .limit(1);

    return toDomain(row, account.type);
  }

  async updateNav(id: string, userId: string, currentNav: number): Promise<Holding> {
    const [row] = await db
      .update(holdings)
      .set({ currentNav, updatedAt: new Date() })
      .where(and(eq(holdings.id, id), eq(holdings.userId, userId)))
      .returning();
    if (!row) throw new Error("Holding not found");

    const [account] = await db
      .select({ type: accounts.type })
      .from(accounts)
      .where(eq(accounts.id, row.accountId))
      .limit(1);

    return toDomain(row, account.type);
  }

  async archive(id: string, userId: string): Promise<void> {
    await db
      .update(holdings)
      .set({ isArchived: true, updatedAt: new Date() })
      .where(and(eq(holdings.id, id), eq(holdings.userId, userId)));
  }
}
