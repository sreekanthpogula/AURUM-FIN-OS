import { NextResponse } from "next/server";
import { z } from "zod";
import { AuthService } from "@/server/application/auth";
import { CategoriesService } from "@/server/application/categories";
import { DrizzleUserRepository } from "@/server/infrastructure/db/user-repository";
import { DrizzleCategoryRepository } from "@/server/infrastructure/db/category-repository";

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  name: z.string().min(1).optional(),
});

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 },
    );
  }

  const authService = new AuthService(new DrizzleUserRepository());
  try {
    const user = await authService.register(
      parsed.data.email,
      parsed.data.password,
      parsed.data.name,
    );
    await new CategoriesService(new DrizzleCategoryRepository()).seedDefaults(
      user.id,
    );
    return NextResponse.json({ id: user.id, email: user.email });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Registration failed" },
      { status: 409 },
    );
  }
}
