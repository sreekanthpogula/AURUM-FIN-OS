import Link from "next/link";
import {
  Wallet,
  TrendingUp,
  PiggyBank,
  ShieldCheck,
  Target,
  Landmark,
} from "lucide-react";
import { auth } from "@/auth";
import { AccountsService } from "@/server/application/accounts";
import { NetWorthService } from "@/server/application/net-worth";
import { CashFlowService } from "@/server/application/cash-flow";
import { RetirementService } from "@/server/application/retirement";
import { DrizzleAccountRepository } from "@/server/infrastructure/db/account-repository";
import { DrizzleSnapshotRepository } from "@/server/infrastructure/db/snapshot-repository";
import { DrizzleTransactionRepository } from "@/server/infrastructure/db/transaction-repository";
import { DrizzleIncomeSourceRepository } from "@/server/infrastructure/db/income-source-repository";
import { DrizzleUserAssumptionsRepository } from "@/server/infrastructure/db/user-assumptions-repository";
import { formatInr } from "@/server/domain/money";
import type { NetWorthChange } from "@/server/domain/net-worth";
import { KpiCard, KpiCardPlaceholder } from "@/components/dashboard/kpi-card";
import { NetWorthTrendChart } from "@/components/dashboard/net-worth-trend-chart";
import { AllocationChart } from "@/components/dashboard/allocation-chart";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

function formatChange(change: NetWorthChange | null): { value: string; positive: boolean } | undefined {
  if (!change) return undefined;
  const sign = change.absolute >= 0 ? "+" : "";
  const percentText =
    change.percent === null ? "" : ` (${sign}${(change.percent * 100).toFixed(1)}%)`;
  return {
    value: `${sign}${formatInr(change.absolute)}${percentText} this month`,
    positive: change.absolute >= 0,
  };
}

export default async function DashboardPage() {
  const session = await auth();
  const userId = session!.user.id;

  const accountsService = new AccountsService(new DrizzleAccountRepository());
  const netWorthService = new NetWorthService(
    new DrizzleAccountRepository(),
    new DrizzleSnapshotRepository(),
  );
  const cashFlowService = new CashFlowService(
    new DrizzleTransactionRepository(),
    new DrizzleIncomeSourceRepository(),
    new DrizzleAccountRepository(),
  );
  const retirementService = new RetirementService(
    new DrizzleUserAssumptionsRepository(),
    new DrizzleAccountRepository(),
    cashFlowService,
  );
  const [accounts, netWorth, { history, monthChange }, healthSnapshot, retirementProjection] =
    await Promise.all([
      accountsService.listAccounts(userId),
      accountsService.getNetWorthSummary(userId),
      netWorthService.getHistory(userId),
      cashFlowService.getFinancialHealthSnapshot(userId),
      retirementService.getProjection(userId),
    ]);

  if (accounts.length === 0) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
        <h1 className="text-page-title mb-2">Welcome to AurumOS</h1>
        <p className="mb-6 max-w-md text-muted-foreground">
          Add your first account — cash, bank, mutual fund, EPF, anything —
          and your net worth dashboard comes alive.
        </p>
        <Button
          nativeButton={false}
          render={<Link href="/accounts">Add your first account</Link>}
        />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-page-title">Dashboard</h1>
        <p className="text-muted-foreground">
          Here&apos;s where your finances stand today.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Net Worth"
          value={formatInr(netWorth.netWorth)}
          icon={Landmark}
          trend={formatChange(monthChange)}
          accent={netWorth.netWorth < 0 ? "destructive" : "primary"}
        />
        <KpiCard
          label="Total Assets"
          value={formatInr(netWorth.totalAssets)}
          icon={Wallet}
          accent="success"
        />
        <KpiCard
          label="Total Liabilities"
          value={formatInr(netWorth.totalLiabilities)}
          icon={ShieldCheck}
          accent="destructive"
        />
        <KpiCard
          label="Accounts Tracked"
          value={String(accounts.length)}
          icon={TrendingUp}
        />
        {healthSnapshot.savingsRate === null ? (
          <KpiCardPlaceholder
            label="Monthly Savings Rate"
            icon={PiggyBank}
            comingIn="Add an income source on the Cash Flow page"
          />
        ) : (
          <KpiCard
            label="Monthly Savings Rate"
            value={`${(healthSnapshot.savingsRate * 100).toFixed(0)}%`}
            icon={PiggyBank}
            accent={healthSnapshot.savingsRate >= 0 ? "success" : "destructive"}
          />
        )}
        {retirementProjection === null ? (
          <KpiCardPlaceholder
            label="FIRE Progress"
            icon={Target}
            comingIn="Set up your assumptions on the Retirement page"
          />
        ) : (
          <KpiCard
            label="FIRE Progress"
            value={`${Math.min(999, Math.round((retirementProjection.corpusByYear[0].corpus / retirementProjection.fireNumbers.standard) * 100))}%`}
            icon={Target}
            accent={retirementProjection.onTrackForStandardFire ? "success" : "primary"}
          />
        )}
        {healthSnapshot.healthScore === null ? (
          <KpiCardPlaceholder
            label="Financial Health Score"
            icon={ShieldCheck}
            comingIn="Add an income source on the Cash Flow page"
          />
        ) : (
          <KpiCard
            label="Financial Health Score"
            value={`${healthSnapshot.healthScore.score}/100`}
            icon={ShieldCheck}
          />
        )}
        {healthSnapshot.emergencyFundMonths === null ? (
          <KpiCardPlaceholder
            label="Emergency Fund"
            icon={Wallet}
            comingIn="Log expenses on the Cash Flow page"
          />
        ) : (
          <KpiCard
            label="Emergency Fund"
            value={`${healthSnapshot.emergencyFundMonths.toFixed(1)} months`}
            icon={Wallet}
          />
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-section-heading">Net Worth Trend</CardTitle>
          </CardHeader>
          <CardContent>
            {history.length >= 2 ? (
              <NetWorthTrendChart history={history} />
            ) : (
              <div className="flex h-64 items-center justify-center text-center text-sm text-muted-foreground">
                Come back tomorrow — the trend line needs at least two days
                of history to draw.
              </div>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-section-heading">Allocation</CardTitle>
          </CardHeader>
          <CardContent>
            <AllocationChart breakdown={netWorth.breakdown} />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="py-4">
          <p className="font-medium">AI-generated insight feed</p>
          <p className="text-sm text-muted-foreground">
            Lands in Phase 5 once the calculators it narrates over exist —
            see docs/ROADMAP.md.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
