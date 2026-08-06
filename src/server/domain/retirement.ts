import type { MinorUnits } from "./money";
import { annualRateToMonthly, futureValue } from "./finance-math";

export interface UserAssumptions {
  userId: string;
  currentAge: number;
  retirementAge: number;
  expectedAnnualReturnBps: number;
  inflationBps: number;
  withdrawalRateBps: number;
  annualExpensesOverride: MinorUnits | null;
}

export interface UserAssumptionsRepository {
  find(userId: string): Promise<UserAssumptions | null>;
  upsert(input: UserAssumptions): Promise<UserAssumptions>;
}

/** annualExpenses / withdrawalRate — the classic FIRE-number formula. */
export function calculateFireNumber(
  annualExpenses: MinorUnits,
  withdrawalRate: number,
): MinorUnits {
  if (withdrawalRate <= 0) return 0;
  return Math.round(annualExpenses / withdrawalRate);
}

/** The corpus needed today to grow, untouched, into the FIRE number by retirement. */
export function calculateCoastFireNumber(
  fireNumber: MinorUnits,
  expectedAnnualReturn: number,
  yearsToRetirement: number,
): MinorUnits {
  if (yearsToRetirement <= 0) return fireNumber;
  return Math.round(fireNumber / Math.pow(1 + expectedAnnualReturn, yearsToRetirement));
}

export interface FireNumbers {
  /** 70% of standard expenses — a bare-minimum lifestyle. */
  lean: MinorUnits;
  standard: MinorUnits;
  /** 175% of standard expenses — a comfortably padded lifestyle. */
  fat: MinorUnits;
  coast: MinorUnits;
}

export interface CorpusAtYear {
  year: number;
  corpus: MinorUnits;
}

export interface RetirementProjection {
  fireNumbers: FireNumbers;
  projectedCorpusAtRetirement: MinorUnits;
  onTrackForStandardFire: boolean;
  yearsToRetirement: number;
  corpusByYear: CorpusAtYear[];
}

/**
 * Deterministic corpus projection (docs/ROADMAP.md Phase 4: deterministic
 * first, Monte Carlo later once trusted). Lean/Fat multipliers (0.7x /
 * 1.75x of standard expenses) are a documented convention, not a
 * universal rule — tune here if a different split fits better.
 */
export function projectRetirement(input: {
  currentCorpus: MinorUnits;
  monthlyContribution: MinorUnits;
  annualExpenses: MinorUnits;
  expectedAnnualReturn: number;
  withdrawalRate: number;
  yearsToRetirement: number;
}): RetirementProjection {
  const standard = calculateFireNumber(input.annualExpenses, input.withdrawalRate);
  const lean = calculateFireNumber(Math.round(input.annualExpenses * 0.7), input.withdrawalRate);
  const fat = calculateFireNumber(Math.round(input.annualExpenses * 1.75), input.withdrawalRate);
  const coast = calculateCoastFireNumber(
    standard,
    input.expectedAnnualReturn,
    input.yearsToRetirement,
  );

  const monthlyRate = annualRateToMonthly(input.expectedAnnualReturn);
  const months = Math.round(input.yearsToRetirement * 12);
  const projectedCorpusAtRetirement = Math.round(
    futureValue(input.currentCorpus, input.monthlyContribution, monthlyRate, months),
  );

  const wholeYears = Math.max(1, Math.round(input.yearsToRetirement));
  const corpusByYear: CorpusAtYear[] = Array.from({ length: wholeYears + 1 }, (_, year) => ({
    year,
    corpus: Math.round(
      futureValue(input.currentCorpus, input.monthlyContribution, monthlyRate, year * 12),
    ),
  }));

  return {
    fireNumbers: { lean, standard, fat, coast },
    projectedCorpusAtRetirement,
    corpusByYear,
    onTrackForStandardFire: projectedCorpusAtRetirement >= standard,
    yearsToRetirement: input.yearsToRetirement,
  };
}
