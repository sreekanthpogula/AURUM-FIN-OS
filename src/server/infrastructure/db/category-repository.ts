import { eq } from "drizzle-orm";
import { db } from "./client";
import { categories } from "./schema";
import type { Category, CategoryRepository } from "@/server/domain/category";

function toDomain(row: typeof categories.$inferSelect): Category {
  return {
    id: row.id,
    userId: row.userId,
    name: row.name,
    parentId: row.parentId,
    icon: row.icon,
  };
}

export class DrizzleCategoryRepository implements CategoryRepository {
  async findByUser(userId: string): Promise<Category[]> {
    const rows = await db
      .select()
      .from(categories)
      .where(eq(categories.userId, userId));
    return rows.map(toDomain);
  }

  async createMany(
    userId: string,
    input: { name: string; icon: string }[],
  ): Promise<Category[]> {
    if (input.length === 0) return [];
    const rows = await db
      .insert(categories)
      .values(input.map((c) => ({ userId, name: c.name, icon: c.icon })))
      .returning();
    return rows.map(toDomain);
  }
}
