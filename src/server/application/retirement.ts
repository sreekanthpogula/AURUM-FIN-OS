import type { AccountRepository, AccountType } from "@/server/domain/account";
import type { UserAssumptions, UserAssumptionsRepository } from "@/server/domain/retirement";
import { projectRetirement, type RetirementProjection } from "@/server/domain/retirement";
import type { CashFlowService } from "./cash-flow";

/**
 * Illiquid real estate is intentionally excluded — FIRE corpus
 * conventionally means what you could actually draw down, not your house.
 */
const RETIREMENT_CORPUS_TYPES = new Set<AccountType>([
  "mutual_fund",
  "stock",
  "gold",
  "epf",
  "nps",
  "ppf",
  "crypto",
]);

export class RetirementService {
  constructor(
    private readonly assumptions: UserAssumptionsRepository,
    private readonly accounts: AccountRepository,
    private readonly cashFlow: CashFlowService,
  ) {}

  getAssumptions(userId: string): Promise<UserAssumptions | null> {
    return this.assumptions.find(userId);
  }

  saveAssumptions(input: UserAssumptions): Promise<UserAssumptions> {
    return this.assumptions.upsert(input);
  }

  /**
   * null means "not enough data yet" (no assumptions saved, or no
   * expense history and no manual override) — never a fabricated number.
   */
  async getProjection(userId: string): Promise<RetirementProjection | null> {
    const assumptions = await this.assumptions.find(userId);
    if (!assumptions) return null;

    const [accounts, snapshot] = await Promise.all([
      this.accounts.findByUser(userId),
      this.cashFlow.getFinancialHealthSnapshot(userId),
    ]);

    const annualExpenses =
      assumptions.annualExpensesOverride ??
      (snapshot.monthlyExpenses !== null ? snapshot.monthlyExpenses * 12 : null);
    if (annualExpenses === null) return null;

    const currentCorpus = accounts
      .filter((a) => !a.isArchived && RETIREMENT_CORPUS_TYPES.has(a.type))
      .reduce((sum, a) => sum + a.currentBalance, 0);

    const monthlyContribution = Math.max(0, snapshot.monthlyIncome - (snapshot.monthlyExpenses ?? 0));

    return projectRetirement({
      currentCorpus,
      monthlyContribution,
      annualExpenses,
      expectedAnnualReturn: assumptions.expectedAnnualReturnBps / 10000,
      withdrawalRate: assumptions.withdrawalRateBps / 10000,
      yearsToRetirement: Math.max(0, assumptions.retirementAge - assumptions.currentAge),
    });
  }
}
