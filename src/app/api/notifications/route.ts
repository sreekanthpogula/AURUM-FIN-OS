import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { NotificationsService } from "@/server/application/notifications";
import { InsuranceService } from "@/server/application/insurance";
import { GoalsService } from "@/server/application/goals";
import { CashFlowService } from "@/server/application/cash-flow";
import { RetirementService } from "@/server/application/retirement";
import { DrizzleInsurancePolicyRepository } from "@/server/infrastructure/db/insurance-repository";
import { DrizzleIncomeSourceRepository } from "@/server/infrastructure/db/income-source-repository";
import { DrizzleGoalRepository } from "@/server/infrastructure/db/goal-repository";
import { DrizzleAccountRepository } from "@/server/infrastructure/db/account-repository";
import { DrizzleTransactionRepository } from "@/server/infrastructure/db/transaction-repository";
import { DrizzleUserAssumptionsRepository } from "@/server/infrastructure/db/user-assumptions-repository";

export async function GET() {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const cashFlowService = new CashFlowService(
    new DrizzleTransactionRepository(),
    new DrizzleIncomeSourceRepository(),
    new DrizzleAccountRepository(),
  );
  const service = new NotificationsService(
    new InsuranceService(new DrizzleInsurancePolicyRepository(), new DrizzleIncomeSourceRepository()),
    new GoalsService(new DrizzleGoalRepository()),
    cashFlowService,
    new RetirementService(new DrizzleUserAssumptionsRepository(), new DrizzleAccountRepository(), cashFlowService),
  );

  const notifications = await service.getNotifications(session.user.id);
  return NextResponse.json({ notifications });
}
