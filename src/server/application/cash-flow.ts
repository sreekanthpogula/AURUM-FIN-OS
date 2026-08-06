import type { AccountRepository } from "@/server/domain/account";
import type { Category } from "@/server/domain/category";
import type { IncomeSourceRepository } from "@/server/domain/income";
import { forecastAnnualIncome, forecastMonthlyIncome } from "@/server/domain/income";
import type {
  NewTransactionInput,
  Transaction,
  TransactionRepository,
} from "@/server/domain/transaction";
import {
  averageMonthlyExpenses,
  buildCategoryBreakdown,
  buildMonthlyCashFlow,
  calculateDebtToIncomeRatio,
  calculateEmergencyFundMonths,
  calculateFinancialHealthScore,
  calculateSavingsRate,
  type CategoryBreakdownItem,
  type FinancialHealthScore,
  type MonthlyCashFlow,
} from "@/server/domain/cash-flow";
import { calculateNetWorth } from "@/server/domain/net-worth";

const LIQUID_ACCOUNT_TYPES = new Set(["cash", "bank"]);

export interface FinancialHealthSnapshot {
  monthlyIncome: number;
  monthlyExpenses: number | null;
  savingsRate: number | null;
  emergencyFundMonths: number | null;
  debtToIncomeRatio: number | null;
  healthScore: FinancialHealthScore | null;
}

export class CashFlowService {
  constructor(
    private readonly transactions: TransactionRepository,
    private readonly incomeSources: IncomeSourceRepository,
    private readonly accounts: AccountRepository,
  ) {}

  addTransaction(input: NewTransactionInput): Promise<Transaction> {
    return this.transactions.create(input);
  }

  deleteTransaction(id: string, userId: string): Promise<void> {
    return this.transactions.delete(id, userId);
  }

  async getRecentTransactions(userId: string, months = 6): Promise<Transaction[]> {
    const since = new Date();
    since.setMonth(since.getMonth() - months);
    return this.transactions.findByUser(userId, since);
  }

  async getMonthlyCashFlow(userId: string, months = 6): Promise<MonthlyCashFlow[]> {
    const txs = await this.getRecentTransactions(userId, months);
    return buildMonthlyCashFlow(txs);
  }

  async getCurrentMonthCategoryBreakdown(
    userId: string,
    categories: Category[],
  ): Promise<CategoryBreakdownItem[]> {
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);
    const txs = await this.transactions.findByUser(userId, startOfMonth);
    return buildCategoryBreakdown(txs, categories);
  }

  /**
   * Blends forecasted income (from income sources — what you've told us
   * you earn) with actual spending (from logged transactions) — logging
   * every salary credit shouldn't be required to get a savings rate.
   */
  async getFinancialHealthSnapshot(userId: string): Promise<FinancialHealthSnapshot> {
    const [sources, history, accounts] = await Promise.all([
      this.incomeSources.findByUser(userId),
      this.getMonthlyCashFlow(userId, 6),
      this.accounts.findByUser(userId),
    ]);

    const monthlyIncome = forecastMonthlyIncome(sources);
    const annualIncome = forecastAnnualIncome(sources);
    const monthlyExpenses = averageMonthlyExpenses(history);
    const savingsRate =
      monthlyExpenses === null
        ? calculateSavingsRate(monthlyIncome, 0)
        : calculateSavingsRate(monthlyIncome, monthlyExpenses);

    const liquidAssets = accounts
      .filter((a) => !a.isArchived && LIQUID_ACCOUNT_TYPES.has(a.type))
      .reduce((sum, a) => sum + a.currentBalance, 0);
    const emergencyFundMonths =
      monthlyExpenses === null ? null : calculateEmergencyFundMonths(liquidAssets, monthlyExpenses);

    const { totalLiabilities } = calculateNetWorth(accounts);
    const debtToIncomeRatio = calculateDebtToIncomeRatio(totalLiabilities, annualIncome);

    const healthScore = calculateFinancialHealthScore({
      savingsRate,
      emergencyFundMonths,
      debtToIncomeRatio,
    });

    return {
      monthlyIncome,
      monthlyExpenses,
      savingsRate,
      emergencyFundMonths,
      debtToIncomeRatio,
      healthScore,
    };
  }
}
