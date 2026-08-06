"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { auth } from "@/auth";
import { GoalsService } from "@/server/application/goals";
import { DrizzleGoalRepository } from "@/server/infrastructure/db/goal-repository";
import { rupeesToMinorUnits } from "@/server/domain/money";

function createGoalsService() {
  return new GoalsService(new DrizzleGoalRepository());
}

const addGoalSchema = z.object({
  name: z.string().min(1),
  targetAmountRupees: z.coerce.number().positive(),
  currentAmountRupees: z.coerce.number().min(0).default(0),
  targetDate: z.string().min(1),
  monthlyContributionRupees: z.coerce.number().min(0).default(0),
  expectedAnnualReturnPercent: z.coerce.number().min(0).max(50).default(8),
});

export async function addGoalAction(formData: FormData) {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");

  const parsed = addGoalSchema.parse({
    name: formData.get("name"),
    targetAmountRupees: formData.get("targetAmountRupees"),
    currentAmountRupees: formData.get("currentAmountRupees") || 0,
    targetDate: formData.get("targetDate"),
    monthlyContributionRupees: formData.get("monthlyContributionRupees") || 0,
    expectedAnnualReturnPercent: formData.get("expectedAnnualReturnPercent") || 8,
  });

  await createGoalsService().addGoal({
    userId: session.user.id,
    name: parsed.name,
    targetAmount: rupeesToMinorUnits(parsed.targetAmountRupees),
    currentAmount: rupeesToMinorUnits(parsed.currentAmountRupees),
    targetDate: parsed.targetDate,
    monthlyContribution: rupeesToMinorUnits(parsed.monthlyContributionRupees),
    expectedAnnualReturnBps: Math.round(parsed.expectedAnnualReturnPercent * 100),
  });

  revalidatePath("/goals");
  revalidatePath("/dashboard");
}

const updateProgressSchema = z.object({
  goalId: z.string().uuid(),
  currentAmountRupees: z.coerce.number().min(0),
});

export async function updateGoalProgressAction(formData: FormData) {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");

  const parsed = updateProgressSchema.parse({
    goalId: formData.get("goalId"),
    currentAmountRupees: formData.get("currentAmountRupees"),
  });

  await createGoalsService().updateProgress(
    parsed.goalId,
    session.user.id,
    rupeesToMinorUnits(parsed.currentAmountRupees),
  );

  revalidatePath("/goals");
  revalidatePath("/dashboard");
}

export async function deleteGoalAction(goalId: string) {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");

  await createGoalsService().deleteGoal(goalId, session.user.id);

  revalidatePath("/goals");
  revalidatePath("/dashboard");
}
