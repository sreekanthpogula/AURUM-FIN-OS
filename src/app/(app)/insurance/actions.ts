"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { auth } from "@/auth";
import { InsuranceService } from "@/server/application/insurance";
import { DrizzleInsurancePolicyRepository } from "@/server/infrastructure/db/insurance-repository";
import { DrizzleIncomeSourceRepository } from "@/server/infrastructure/db/income-source-repository";
import { INSURANCE_TYPES, PREMIUM_FREQUENCIES } from "@/server/domain/insurance";
import { rupeesToMinorUnits } from "@/server/domain/money";

function createInsuranceService() {
  return new InsuranceService(
    new DrizzleInsurancePolicyRepository(),
    new DrizzleIncomeSourceRepository(),
  );
}

const addPolicySchema = z.object({
  type: z.enum(INSURANCE_TYPES),
  provider: z.string().min(1),
  coverAmountRupees: z.coerce.number().positive(),
  premiumAmountRupees: z.coerce.number().positive(),
  premiumFrequency: z.enum(PREMIUM_FREQUENCIES),
  policyNumber: z.string().optional(),
  expiryDate: z.string().optional(),
});

export async function addPolicyAction(formData: FormData) {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");

  const parsed = addPolicySchema.parse({
    type: formData.get("type"),
    provider: formData.get("provider"),
    coverAmountRupees: formData.get("coverAmountRupees"),
    premiumAmountRupees: formData.get("premiumAmountRupees"),
    premiumFrequency: formData.get("premiumFrequency"),
    policyNumber: formData.get("policyNumber") || undefined,
    expiryDate: formData.get("expiryDate") || undefined,
  });

  await createInsuranceService().addPolicy({
    userId: session.user.id,
    type: parsed.type,
    provider: parsed.provider,
    coverAmount: rupeesToMinorUnits(parsed.coverAmountRupees),
    premiumAmount: rupeesToMinorUnits(parsed.premiumAmountRupees),
    premiumFrequency: parsed.premiumFrequency,
    policyNumber: parsed.policyNumber ?? null,
    expiryDate: parsed.expiryDate ?? null,
  });

  revalidatePath("/insurance");
}

export async function archivePolicyAction(policyId: string) {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");

  await createInsuranceService().archivePolicy(policyId, session.user.id);

  revalidatePath("/insurance");
}
