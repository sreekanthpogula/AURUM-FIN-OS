"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { auth } from "@/auth";
import { RetirementService } from "@/server/application/retirement";
import { CashFlowService } from "@/server/application/cash-flow";
import { DrizzleUserAssumptionsRepository } from "@/server/infrastructure/db/user-assumptions-repository";
import { DrizzleAccountRepository } from "@/server/infrastructure/db/account-repository";
import { DrizzleTransactionRepository } from "@/server/infrastructure/db/transaction-repository";
import { DrizzleIncomeSourceRepository } from "@/server/infrastructure/db/income-source-repository";
import { rupeesToMinorUnits } from "@/server/domain/money";

const saveAssumptionsSchema = z.object({
  currentAge: z.coerce.number().int().min(16).max(100),
  retirementAge: z.coerce.number().int().min(16).max(100),
  expectedAnnualReturnPercent: z.coerce.number().min(0).max(50),
  inflationPercent: z.coerce.number().min(0).max(50),
  withdrawalRatePercent: z.coerce.number().min(0.1).max(50),
  annualExpensesOverrideRupees: z.coerce.number().min(0).optional(),
});

export async function saveAssumptionsAction(formData: FormData) {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");

  const raw = Object.fromEntries(formData.entries());
  const parsed = saveAssumptionsSchema.parse({
    ...raw,
    annualExpensesOverrideRupees: raw.annualExpensesOverrideRupees || undefined,
  });

  const service = new RetirementService(
    new DrizzleUserAssumptionsRepository(),
    new DrizzleAccountRepository(),
    new CashFlowService(
      new DrizzleTransactionRepository(),
      new DrizzleIncomeSourceRepository(),
      new DrizzleAccountRepository(),
    ),
  );

  await service.saveAssumptions({
    userId: session.user.id,
    currentAge: parsed.currentAge,
    retirementAge: parsed.retirementAge,
    expectedAnnualReturnBps: Math.round(parsed.expectedAnnualReturnPercent * 100),
    inflationBps: Math.round(parsed.inflationPercent * 100),
    withdrawalRateBps: Math.round(parsed.withdrawalRatePercent * 100),
    annualExpensesOverride: parsed.annualExpensesOverrideRupees
      ? rupeesToMinorUnits(parsed.annualExpensesOverrideRupees)
      : null,
  });

  revalidatePath("/retirement");
  revalidatePath("/dashboard");
}
