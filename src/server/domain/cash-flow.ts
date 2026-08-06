import type { MinorUnits } from "./money";
import type { Category } from "./category";

export interface CategoryBreakdownItem {
  categoryId: string | null;
  categoryName: string;
  total: MinorUnits;
}

/** Expense-only breakdown by category for whatever transactions are passed in (caller filters by month). */
export function buildCategoryBreakdown(
  transactions: { amount: MinorUnits; categoryId: string | null }[],
  categories: Category[],
): CategoryBreakdownItem[] {
  const byCategory = new Map<string, MinorUnits>();

  for (const tx of transactions) {
    if (tx.amount >= 0) continue;
    const key = tx.categoryId ?? "uncategorized";
    byCategory.set(key, (byCategory.get(key) ?? 0) + Math.abs(tx.amount));
  }

  return Array.from(byCategory.entries())
    .map(([categoryId, total]) => ({
      categoryId: categoryId === "uncategorized" ? null : categoryId,
      categoryName:
        categoryId === "uncategorized"
          ? "Uncategorized"
          : categories.find((c) => c.id === categoryId)?.name ?? "Unknown",
      total,
    }))
    .sort((a, b) => b.total - a.total);
}

export interface MonthlyCashFlow {
  /** YYYY-MM */
  month: string;
  income: MinorUnits;
  expenses: MinorUnits;
  net: MinorUnits;
}

/** Groups signed transactions into calendar months (income positive, expense negative kept separate for readability). */
export function buildMonthlyCashFlow(
  transactions: { amount: MinorUnits; occurredAt: Date }[],
): MonthlyCashFlow[] {
  const byMonth = new Map<string, { income: number; expenses: number }>();

  for (const tx of transactions) {
    const month = tx.occurredAt.toISOString().slice(0, 7);
    const bucket = byMonth.get(month) ?? { income: 0, expenses: 0 };
    if (tx.amount > 0) bucket.income += tx.amount;
    else bucket.expenses += Math.abs(tx.amount);
    byMonth.set(month, bucket);
  }

  return Array.from(byMonth.entries())
    .map(([month, { income, expenses }]) => ({
      month,
      income,
      expenses,
      net: income - expenses,
    }))
    .sort((a, b) => a.month.localeCompare(b.month));
}

/** Average actual monthly expense across whatever history exists; null if none. */
export function averageMonthlyExpenses(history: MonthlyCashFlow[]): MinorUnits | null {
  if (history.length === 0) return null;
  const total = history.reduce((sum, month) => sum + month.expenses, 0);
  return Math.round(total / history.length);
}

/** null when income is zero/unknown — a rate is undefined, not zero. */
export function calculateSavingsRate(
  income: MinorUnits,
  expenses: MinorUnits,
): number | null {
  if (income <= 0) return null;
  return (income - expenses) / income;
}

/** How many months of expenses the liquid (cash + bank) balance covers. */
export function calculateEmergencyFundMonths(
  liquidAssets: MinorUnits,
  monthlyExpenses: MinorUnits,
): number | null {
  if (monthlyExpenses <= 0) return null;
  return liquidAssets / monthlyExpenses;
}

/** Total liabilities as a share of annual income. */
export function calculateDebtToIncomeRatio(
  totalLiabilities: MinorUnits,
  annualIncome: MinorUnits,
): number | null {
  if (annualIncome <= 0) return null;
  return totalLiabilities / annualIncome;
}

export interface FinancialHealthScore {
  score: number; // 0-100
  breakdown: {
    savingsRate: { value: number; points: number; max: number };
    emergencyFund: { value: number; points: number; max: number };
    debtToIncome: { value: number; points: number; max: number };
  };
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/**
 * Composite 0-100 score. Weights and targets are a documented rubric, not
 * a universal financial truth — tune here if the targets don't fit:
 *   - Savings rate: 40 pts, full credit at >=20% saved (common FI guidance).
 *   - Emergency fund: 30 pts, full credit at >=6 months of expenses in cash/bank.
 *   - Debt-to-income: 30 pts, full credit at <=36% (a standard DTI guideline),
 *     0 pts at >=100% (a full year of income owed in debt).
 * Returns null if there's no income data yet — the score would otherwise
 * be a guess dressed as a number.
 */
export function calculateFinancialHealthScore(input: {
  savingsRate: number | null;
  emergencyFundMonths: number | null;
  debtToIncomeRatio: number | null;
}): FinancialHealthScore | null {
  if (input.savingsRate === null) return null;

  const savingsRateValue = input.savingsRate;
  const savingsPoints = clamp(savingsRateValue / 0.2, 0, 1) * 40;

  const emergencyMonths = input.emergencyFundMonths ?? 0;
  const emergencyPoints = clamp(emergencyMonths / 6, 0, 1) * 30;

  const dti = input.debtToIncomeRatio ?? 0;
  const dtiPoints =
    dti <= 0.36 ? 30 : clamp(1 - (dti - 0.36) / (1 - 0.36), 0, 1) * 30;

  const score = Math.round(savingsPoints + emergencyPoints + dtiPoints);

  return {
    score,
    breakdown: {
      savingsRate: { value: savingsRateValue, points: Math.round(savingsPoints), max: 40 },
      emergencyFund: { value: emergencyMonths, points: Math.round(emergencyPoints), max: 30 },
      debtToIncome: { value: dti, points: Math.round(dtiPoints), max: 30 },
    },
  };
}
