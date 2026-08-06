"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { auth } from "@/auth";
import { InvestmentsService } from "@/server/application/investments";
import { DrizzleHoldingRepository } from "@/server/infrastructure/db/holding-repository";
import { DrizzleInvestmentTargetRepository } from "@/server/infrastructure/db/investment-target-repository";
import { ACCOUNT_TYPES } from "@/server/domain/account";
import { rupeesToMinorUnits } from "@/server/domain/money";

function createInvestmentsService() {
  return new InvestmentsService(
    new DrizzleHoldingRepository(),
    new DrizzleInvestmentTargetRepository(),
  );
}

const addHoldingSchema = z.object({
  accountId: z.string().uuid(),
  name: z.string().min(1),
  units: z.coerce.number().positive(),
  avgCostPerUnitRupees: z.coerce.number().positive(),
  currentNavRupees: z.coerce.number().positive(),
  purchaseDate: z.string().min(1),
});

export async function addHoldingAction(formData: FormData) {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");

  const parsed = addHoldingSchema.parse({
    accountId: formData.get("accountId"),
    name: formData.get("name"),
    units: formData.get("units"),
    avgCostPerUnitRupees: formData.get("avgCostPerUnitRupees"),
    currentNavRupees: formData.get("currentNavRupees"),
    purchaseDate: formData.get("purchaseDate"),
  });

  await createInvestmentsService().addHolding({
    userId: session.user.id,
    accountId: parsed.accountId,
    name: parsed.name,
    units: parsed.units,
    avgCostPerUnit: rupeesToMinorUnits(parsed.avgCostPerUnitRupees),
    currentNav: rupeesToMinorUnits(parsed.currentNavRupees),
    purchaseDate: parsed.purchaseDate,
  });

  revalidatePath("/investments");
  revalidatePath("/dashboard");
}

const updateNavSchema = z.object({
  holdingId: z.string().uuid(),
  currentNavRupees: z.coerce.number().positive(),
});

export async function updateNavAction(formData: FormData) {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");

  const parsed = updateNavSchema.parse({
    holdingId: formData.get("holdingId"),
    currentNavRupees: formData.get("currentNavRupees"),
  });

  await createInvestmentsService().updateNav(
    parsed.holdingId,
    session.user.id,
    rupeesToMinorUnits(parsed.currentNavRupees),
  );

  revalidatePath("/investments");
  revalidatePath("/dashboard");
}

export async function archiveHoldingAction(holdingId: string) {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");

  await createInvestmentsService().archiveHolding(holdingId, session.user.id);

  revalidatePath("/investments");
  revalidatePath("/dashboard");
}

const setTargetSchema = z.object({
  assetClass: z.enum(ACCOUNT_TYPES),
  targetPercent: z.coerce.number().min(0).max(100),
});

export async function setTargetAction(formData: FormData) {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");

  const parsed = setTargetSchema.parse({
    assetClass: formData.get("assetClass"),
    targetPercent: formData.get("targetPercent"),
  });

  await createInvestmentsService().setTarget(
    session.user.id,
    parsed.assetClass,
    Math.round(parsed.targetPercent),
  );

  revalidatePath("/investments");
}
