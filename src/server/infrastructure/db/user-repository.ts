import { eq } from "drizzle-orm";
import { db } from "./client";
import { users } from "./schema";
import type { User, UserRepository } from "@/server/domain/user";

function toDomain(row: typeof users.$inferSelect): User {
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    passwordHash: row.passwordHash,
  };
}

export class DrizzleUserRepository implements UserRepository {
  async findByEmail(email: string): Promise<User | null> {
    const rows = await db
      .select()
      .from(users)
      .where(eq(users.email, email))
      .limit(1);
    return rows[0] ? toDomain(rows[0]) : null;
  }

  async create(input: {
    email: string;
    name?: string;
    passwordHash: string;
  }): Promise<User> {
    const [row] = await db
      .insert(users)
      .values({
        email: input.email,
        name: input.name ?? null,
        passwordHash: input.passwordHash,
      })
      .returning();
    return toDomain(row);
  }
}
