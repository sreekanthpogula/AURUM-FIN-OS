"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { auth } from "@/auth";
import { CashFlowService } from "@/server/application/cash-flow";
import { IncomeService } from "@/server/application/income";
import { DrizzleAccountRepository } from "@/server/infrastructure/db/account-repository";
import { DrizzleIncomeSourceRepository } from "@/server/infrastructure/db/income-source-repository";
import { DrizzleTransactionRepository } from "@/server/infrastructure/db/transaction-repository";
import { INCOME_FREQUENCIES, INCOME_TYPES } from "@/server/domain/income";
import { rupeesToMinorUnits } from "@/server/domain/money";

function createCashFlowService() {
  return new CashFlowService(
    new DrizzleTransactionRepository(),
    new DrizzleIncomeSourceRepository(),
    new DrizzleAccountRepository(),
  );
}

const addTransactionSchema = z.object({
  accountId: z.string().uuid(),
  categoryId: z.string().uuid().optional(),
  kind: z.enum(["income", "expense"]),
  amountRupees: z.coerce.number().positive(),
  description: z.string().optional(),
  occurredAt: z.string().min(1),
});

export async function addTransactionAction(formData: FormData) {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");

  const parsed = addTransactionSchema.parse({
    accountId: formData.get("accountId"),
    categoryId: formData.get("categoryId") || undefined,
    kind: formData.get("kind"),
    amountRupees: formData.get("amountRupees"),
    description: formData.get("description") || undefined,
    occurredAt: formData.get("occurredAt"),
  });

  const signedAmount =
    parsed.kind === "income"
      ? rupeesToMinorUnits(parsed.amountRupees)
      : -rupeesToMinorUnits(parsed.amountRupees);

  await createCashFlowService().addTransaction({
    userId: session.user.id,
    accountId: parsed.accountId,
    categoryId: parsed.kind === "expense" ? parsed.categoryId ?? null : null,
    amount: signedAmount,
    description: parsed.description ?? null,
    occurredAt: new Date(parsed.occurredAt),
  });

  revalidatePath("/cash-flow");
  revalidatePath("/dashboard");
}

export async function deleteTransactionAction(transactionId: string) {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");

  await createCashFlowService().deleteTransaction(transactionId, session.user.id);

  revalidatePath("/cash-flow");
  revalidatePath("/dashboard");
}

const addIncomeSourceSchema = z.object({
  name: z.string().min(1),
  type: z.enum(INCOME_TYPES),
  frequency: z.enum(INCOME_FREQUENCIES),
  amountRupees: z.coerce.number().positive(),
  startDate: z.string().min(1),
});

export async function addIncomeSourceAction(formData: FormData) {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");

  const parsed = addIncomeSourceSchema.parse({
    name: formData.get("name"),
    type: formData.get("type"),
    frequency: formData.get("frequency"),
    amountRupees: formData.get("amountRupees"),
    startDate: formData.get("startDate"),
  });

  const incomeService = new IncomeService(new DrizzleIncomeSourceRepository());
  await incomeService.addSource({
    userId: session.user.id,
    name: parsed.name,
    type: parsed.type,
    frequency: parsed.frequency,
    amount: rupeesToMinorUnits(parsed.amountRupees),
    startDate: parsed.startDate,
  });

  revalidatePath("/cash-flow");
  revalidatePath("/dashboard");
}

export async function deactivateIncomeSourceAction(sourceId: string) {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");

  const incomeService = new IncomeService(new DrizzleIncomeSourceRepository());
  await incomeService.deactivateSource(sourceId, session.user.id);

  revalidatePath("/cash-flow");
  revalidatePath("/dashboard");
}
