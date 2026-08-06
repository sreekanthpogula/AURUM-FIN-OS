import { TrendingUp, TrendingDown, Wallet, Percent } from "lucide-react";
import { auth } from "@/auth";
import { AccountsService } from "@/server/application/accounts";
import { InvestmentsService } from "@/server/application/investments";
import { DrizzleAccountRepository } from "@/server/infrastructure/db/account-repository";
import { DrizzleHoldingRepository } from "@/server/infrastructure/db/holding-repository";
import { DrizzleInvestmentTargetRepository } from "@/server/infrastructure/db/investment-target-repository";
import { formatInr } from "@/server/domain/money";
import { KpiCard } from "@/components/dashboard/kpi-card";
import { AddHoldingDialog } from "./add-holding-dialog";
import { HoldingsTable } from "./holdings-table";
import { SetTargetDialog } from "./set-target-dialog";
import { RebalancingTable } from "./rebalancing-table";

export default async function InvestmentsPage() {
  const session = await auth();
  const userId = session!.user.id;

  const accountsService = new AccountsService(new DrizzleAccountRepository());
  const investmentsService = new InvestmentsService(
    new DrizzleHoldingRepository(),
    new DrizzleInvestmentTargetRepository(),
  );

  const [accounts, holdings, summary, rebalancing] = await Promise.all([
    accountsService.listAccounts(userId),
    investmentsService.listHoldingsWithMetrics(userId),
    investmentsService.getPortfolioSummary(userId),
    investmentsService.getRebalancingSuggestions(userId),
  ]);

  const activeAccounts = accounts.filter((a) => !a.isArchived);
  const gainPositive = summary.totalUnrealizedGain >= 0;

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-page-title">Investments</h1>
          <p className="text-muted-foreground">
            Holdings, gains, XIRR, and how close your allocation is to your targets.
          </p>
        </div>
        {activeAccounts.length > 0 && <AddHoldingDialog accounts={activeAccounts} />}
      </div>

      {activeAccounts.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Add an account on the Net Worth page before tracking holdings.
        </p>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <KpiCard
              label="Portfolio Value"
              value={formatInr(summary.totalValue)}
              icon={Wallet}
            />
            <KpiCard
              label="Unrealized Gain"
              value={`${gainPositive ? "+" : ""}${formatInr(summary.totalUnrealizedGain)}`}
              icon={gainPositive ? TrendingUp : TrendingDown}
              accent={gainPositive ? "success" : "destructive"}
            />
            <KpiCard
              label="Portfolio XIRR"
              value={summary.portfolioXirr === null ? "—" : `${(summary.portfolioXirr * 100).toFixed(1)}%`}
              icon={Percent}
            />
            <KpiCard label="Holdings" value={String(holdings.length)} icon={Wallet} />
          </div>

          <div className="space-y-4">
            <h2 className="text-section-heading">Holdings</h2>
            <HoldingsTable holdings={holdings} />
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-section-heading">Allocation vs Target</h2>
              <SetTargetDialog />
            </div>
            <RebalancingTable suggestions={rebalancing} />
          </div>
        </>
      )}
    </div>
  );
}
