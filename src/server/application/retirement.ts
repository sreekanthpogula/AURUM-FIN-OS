import type { AccountRepository, AccountType } from "@/server/domain/account";
import type { UserAssumptions, UserAssumptionsRepository } from "@/server/domain/retirement";
import { projectRetirement, type RetirementProjection } from "@/server/domain/retirement";
import { annualRateToMonthly, monthsToReachTarget } from "@/server/domain/finance-math";
import type { CashFlowService } from "./cash-flow";

export interface SipIncreaseSimulation {
  additionalMonthlyContribution: number;
  baselineMonthsToTarget: number | null;
  acceleratedMonthsToTarget: number | null;
  monthsEarlier: number | null;
}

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

  /** Shared by getProjection and simulateSipIncrease — null propagates the same "not enough data" signal. */
  private async gatherInputs(userId: string) {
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

    return { assumptions, annualExpenses, currentCorpus, monthlyContribution };
  }

  /**
   * null means "not enough data yet" (no assumptions saved, or no
   * expense history and no manual override) — never a fabricated number.
   */
  async getProjection(userId: string): Promise<RetirementProjection | null> {
    const inputs = await this.gatherInputs(userId);
    if (!inputs) return null;

    return projectRetirement({
      currentCorpus: inputs.currentCorpus,
      monthlyContribution: inputs.monthlyContribution,
      annualExpenses: inputs.annualExpenses,
      expectedAnnualReturn: inputs.assumptions.expectedAnnualReturnBps / 10000,
      withdrawalRate: inputs.assumptions.withdrawalRateBps / 10000,
      yearsToRetirement: Math.max(0, inputs.assumptions.retirementAge - inputs.assumptions.currentAge),
    });
  }

  /** "If I increase my SIP by ₹X/month, how much sooner could I hit Standard FIRE?" */
  async simulateSipIncrease(
    userId: string,
    additionalMonthlyContribution: number,
  ): Promise<SipIncreaseSimulation | null> {
    const inputs = await this.gatherInputs(userId);
    if (!inputs) return null;

    const withdrawalRate = inputs.assumptions.withdrawalRateBps / 10000;
    if (withdrawalRate <= 0) return null;
    const fireNumber = Math.round(inputs.annualExpenses / withdrawalRate);
    const monthlyRate = annualRateToMonthly(inputs.assumptions.expectedAnnualReturnBps / 10000);

    const baselineMonthsToTarget = monthsToReachTarget(
      inputs.currentCorpus,
      inputs.monthlyContribution,
      monthlyRate,
      fireNumber,
    );
    const acceleratedMonthsToTarget = monthsToReachTarget(
      inputs.currentCorpus,
      inputs.monthlyContribution + additionalMonthlyContribution,
      monthlyRate,
      fireNumber,
    );

    const monthsEarlier =
      baselineMonthsToTarget !== null && acceleratedMonthsToTarget !== null
        ? baselineMonthsToTarget - acceleratedMonthsToTarget
        : null;

    return {
      additionalMonthlyContribution,
      baselineMonthsToTarget,
      acceleratedMonthsToTarget,
      monthsEarlier,
    };
  }
}
