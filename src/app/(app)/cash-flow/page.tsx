import { Wallet, TrendingDown, TrendingUp, PiggyBank } from "lucide-react";
import { auth } from "@/auth";
import { AccountsService } from "@/server/application/accounts";
import { CashFlowService } from "@/server/application/cash-flow";
import { CategoriesService } from "@/server/application/categories";
import { IncomeService } from "@/server/application/income";
import { DrizzleAccountRepository } from "@/server/infrastructure/db/account-repository";
import { DrizzleCategoryRepository } from "@/server/infrastructure/db/category-repository";
import { DrizzleIncomeSourceRepository } from "@/server/infrastructure/db/income-source-repository";
import { DrizzleTransactionRepository } from "@/server/infrastructure/db/transaction-repository";
import { formatInr } from "@/server/domain/money";
import { KpiCard } from "@/components/dashboard/kpi-card";
import { CashFlowChart } from "@/components/cash-flow/cash-flow-chart";
import { ExpenseBreakdownChart } from "@/components/cash-flow/expense-breakdown-chart";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AddTransactionDialog } from "./add-transaction-dialog";
import { AddIncomeSourceDialog } from "./add-income-source-dialog";
import { IncomeSourceList } from "./income-source-list";
import { TransactionList } from "./transaction-list";

function createCashFlowService() {
  return new CashFlowService(
    new DrizzleTransactionRepository(),
    new DrizzleIncomeSourceRepository(),
    new DrizzleAccountRepository(),
  );
}

export default async function CashFlowPage() {
  const session = await auth();
  const userId = session!.user.id;

  const accountsService = new AccountsService(new DrizzleAccountRepository());
  const categoriesService = new CategoriesService(new DrizzleCategoryRepository());
  const incomeService = new IncomeService(new DrizzleIncomeSourceRepository());
  const cashFlowService = createCashFlowService();

  const [accounts, categories, incomeSources, history, transactions, snapshot] =
    await Promise.all([
      accountsService.listAccounts(userId),
      categoriesService.listCategories(userId),
      incomeService.listSources(userId),
      cashFlowService.getMonthlyCashFlow(userId, 6),
      cashFlowService.getRecentTransactions(userId, 3),
      cashFlowService.getFinancialHealthSnapshot(userId),
    ]);

  const categoryBreakdown = await cashFlowService.getCurrentMonthCategoryBreakdown(
    userId,
    categories,
  );

  const activeAccounts = accounts.filter((a) => !a.isArchived);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-page-title">Income, Expenses &amp; Cash Flow</h1>
        <p className="text-muted-foreground">
          What&apos;s coming in, what&apos;s going out, and how healthy that balance is.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Monthly Income"
          value={formatInr(snapshot.monthlyIncome)}
          icon={TrendingUp}
          accent="success"
        />
        <KpiCard
          label="Avg Monthly Expenses"
          value={snapshot.monthlyExpenses === null ? "—" : formatInr(snapshot.monthlyExpenses)}
          icon={TrendingDown}
          accent="destructive"
        />
        <KpiCard
          label="Savings Rate"
          value={snapshot.savingsRate === null ? "—" : `${(snapshot.savingsRate * 100).toFixed(0)}%`}
          icon={PiggyBank}
        />
        <KpiCard
          label="Financial Health Score"
          value={snapshot.healthScore === null ? "—" : `${snapshot.healthScore.score}/100`}
          icon={Wallet}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-section-heading">Cash Flow (6 months)</CardTitle>
          </CardHeader>
          <CardContent>
            {history.length > 0 ? (
              <CashFlowChart history={history} />
            ) : (
              <div className="flex h-64 items-center justify-center text-sm text-muted-foreground">
                Log a transaction to see this chart.
              </div>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-section-heading">This Month&apos;s Expenses</CardTitle>
          </CardHeader>
          <CardContent>
            <ExpenseBreakdownChart breakdown={categoryBreakdown} />
          </CardContent>
        </Card>
      </div>

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-section-heading">Income Sources</h2>
          <AddIncomeSourceDialog />
        </div>
        <IncomeSourceList sources={incomeSources} />
      </div>

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-section-heading">Recent Transactions</h2>
          {activeAccounts.length > 0 ? (
            <AddTransactionDialog accounts={activeAccounts} categories={categories} />
          ) : null}
        </div>
        {activeAccounts.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Add an account on the Net Worth page before logging transactions.
          </p>
        ) : (
          <TransactionList transactions={transactions} categories={categories} />
        )}
      </div>
    </div>
  );
}
