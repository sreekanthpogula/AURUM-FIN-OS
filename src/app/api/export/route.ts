import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { ExportService } from "@/server/application/export";
import { DrizzleAccountRepository } from "@/server/infrastructure/db/account-repository";
import { DrizzleTransactionRepository } from "@/server/infrastructure/db/transaction-repository";
import { DrizzleIncomeSourceRepository } from "@/server/infrastructure/db/income-source-repository";
import { DrizzleCategoryRepository } from "@/server/infrastructure/db/category-repository";
import { DrizzleHoldingRepository } from "@/server/infrastructure/db/holding-repository";
import { DrizzleInvestmentTargetRepository } from "@/server/infrastructure/db/investment-target-repository";
import { DrizzleGoalRepository } from "@/server/infrastructure/db/goal-repository";
import { DrizzleUserAssumptionsRepository } from "@/server/infrastructure/db/user-assumptions-repository";
import { DrizzleInsurancePolicyRepository } from "@/server/infrastructure/db/insurance-repository";
import { DrizzleDocumentRepository } from "@/server/infrastructure/db/document-repository";
import { encryptWithPassphrase } from "@/server/infrastructure/security/encryption";

const exportRequestSchema = z.object({
  passphrase: z.string().min(8).optional(),
});

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => ({}));
  const parsed = exportRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
  }

  const service = new ExportService(
    new DrizzleAccountRepository(),
    new DrizzleTransactionRepository(),
    new DrizzleIncomeSourceRepository(),
    new DrizzleCategoryRepository(),
    new DrizzleHoldingRepository(),
    new DrizzleInvestmentTargetRepository(),
    new DrizzleGoalRepository(),
    new DrizzleUserAssumptionsRepository(),
    new DrizzleInsurancePolicyRepository(),
    new DrizzleDocumentRepository(),
  );

  const bundle = await service.buildExport(session.user.id);
  const json = JSON.stringify(bundle, null, 2);
  const dateStamp = new Date().toISOString().slice(0, 10);

  if (parsed.data.passphrase) {
    const encrypted = encryptWithPassphrase(json, parsed.data.passphrase);
    return new Response(new Uint8Array(encrypted), {
      headers: {
        "Content-Type": "application/octet-stream",
        "Content-Disposition": `attachment; filename="aurumos-export-${dateStamp}.enc"`,
      },
    });
  }

  return new Response(json, {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="aurumos-export-${dateStamp}.json"`,
    },
  });
}
