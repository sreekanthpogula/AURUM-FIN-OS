import { PiggyBank, Sprout, Gem, Anchor } from "lucide-react";
import { auth } from "@/auth";
import { RetirementService } from "@/server/application/retirement";
import { CashFlowService } from "@/server/application/cash-flow";
import { DrizzleUserAssumptionsRepository } from "@/server/infrastructure/db/user-assumptions-repository";
import { DrizzleAccountRepository } from "@/server/infrastructure/db/account-repository";
import { DrizzleTransactionRepository } from "@/server/infrastructure/db/transaction-repository";
import { DrizzleIncomeSourceRepository } from "@/server/infrastructure/db/income-source-repository";
import { formatInr } from "@/server/domain/money";
import { KpiCard } from "@/components/dashboard/kpi-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AssumptionsForm } from "./assumptions-form";
import { RetirementProjectionChart } from "./retirement-projection-chart";

export default async function RetirementPage() {
  const session = await auth();
  const userId = session!.user.id;

  const service = new RetirementService(
    new DrizzleUserAssumptionsRepository(),
    new DrizzleAccountRepository(),
    new CashFlowService(
      new DrizzleTransactionRepository(),
      new DrizzleIncomeSourceRepository(),
      new DrizzleAccountRepository(),
    ),
  );

  const [assumptions, projection] = await Promise.all([
    service.getAssumptions(userId),
    service.getProjection(userId),
  ]);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-page-title">Retirement (FIRE)</h1>
        <p className="text-muted-foreground">
          Your FIRE number, corpus projection, and whether you&apos;re on track — all deterministic.
        </p>
      </div>

      <AssumptionsForm assumptions={assumptions} />

      {!projection ? (
        <p className="text-sm text-muted-foreground">
          {assumptions
            ? "Add income sources and log some expenses (or set an annual expenses override above) to see your FIRE projection."
            : "Save your assumptions above to see your FIRE projection."}
        </p>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <KpiCard
              label="Lean FIRE"
              value={formatInr(projection.fireNumbers.lean)}
              icon={Sprout}
            />
            <KpiCard
              label="Standard FIRE"
              value={formatInr(projection.fireNumbers.standard)}
              icon={PiggyBank}
              accent={projection.onTrackForStandardFire ? "success" : "destructive"}
            />
            <KpiCard
              label="Fat FIRE"
              value={formatInr(projection.fireNumbers.fat)}
              icon={Gem}
            />
            <KpiCard
              label="Coast FIRE (today)"
              value={formatInr(projection.fireNumbers.coast)}
              icon={Anchor}
            />
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-section-heading">
                Projected Corpus to Retirement ({projection.yearsToRetirement} years)
              </CardTitle>
            </CardHeader>
            <CardContent>
              <RetirementProjectionChart
                corpusByYear={projection.corpusByYear}
                fireNumber={projection.fireNumbers.standard}
              />
            </CardContent>
          </Card>

          <p className="text-sm text-muted-foreground">
            Projected corpus at retirement:{" "}
            <span className="text-numeric font-medium text-foreground">
              {formatInr(projection.projectedCorpusAtRetirement)}
            </span>{" "}
            —{" "}
            {projection.onTrackForStandardFire
              ? "on track for Standard FIRE at your current savings rate."
              : "behind Standard FIRE at your current savings rate. Increase your SIP or push out your retirement age."}
          </p>
        </>
      )}
    </div>
  );
}
