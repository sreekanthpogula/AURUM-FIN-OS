"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { auth } from "@/auth";
import { AccountsService } from "@/server/application/accounts";
import { NetWorthService } from "@/server/application/net-worth";
import { DrizzleAccountRepository } from "@/server/infrastructure/db/account-repository";
import { DrizzleSnapshotRepository } from "@/server/infrastructure/db/snapshot-repository";
import { ACCOUNT_TYPES } from "@/server/domain/account";
import { rupeesToMinorUnits } from "@/server/domain/money";

function createNetWorthService() {
  return new NetWorthService(
    new DrizzleAccountRepository(),
    new DrizzleSnapshotRepository(),
  );
}

const addAccountSchema = z.object({
  name: z.string().min(1, "Name is required"),
  type: z.enum(ACCOUNT_TYPES),
  balanceRupees: z.coerce.number(),
  institution: z.string().optional(),
});

export async function addAccountAction(formData: FormData) {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");

  const parsed = addAccountSchema.parse({
    name: formData.get("name"),
    type: formData.get("type"),
    balanceRupees: formData.get("balanceRupees"),
    institution: formData.get("institution") || undefined,
  });

  const accountsService = new AccountsService(new DrizzleAccountRepository());
  await accountsService.addAccount({
    userId: session.user.id,
    name: parsed.name,
    type: parsed.type,
    currentBalance: rupeesToMinorUnits(parsed.balanceRupees),
    institution: parsed.institution ?? null,
  });
  await createNetWorthService().snapshotToday(session.user.id);

  revalidatePath("/accounts");
  revalidatePath("/dashboard");
}

export async function archiveAccountAction(accountId: string) {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");

  const accountsService = new AccountsService(new DrizzleAccountRepository());
  await accountsService.archiveAccount(accountId, session.user.id);
  await createNetWorthService().snapshotToday(session.user.id);

  revalidatePath("/accounts");
  revalidatePath("/dashboard");
}
