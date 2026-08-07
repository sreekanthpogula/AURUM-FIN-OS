import type { MinorUnits } from "./money";
import {
  annualRateToMonthly,
  futureValue,
  requiredMonthlyContribution as requiredMonthlyContributionFor,
} from "./finance-math";

export interface EducationFundInput {
  currentCostToday: MinorUnits;
  yearsUntilNeeded: number;
  /** Education costs typically inflate faster than general inflation — commonly modeled at 8-10% p.a. in India, vs. ~5-6% general CPI. */
  educationInflationAnnual: number;
  currentSavings: MinorUnits;
  monthlyContribution: MinorUnits;
  expectedAnnualReturn: number;
}

export interface EducationFundProjection {
  inflatedFutureCost: MinorUnits;
  projectedSavings: MinorUnits;
  onTrack: boolean;
  shortfallOrSurplus: MinorUnits;
  requiredMonthlyContribution: MinorUnits;
}

/** Reuses the same TVM math as goals/retirement — this is a goal with an inflation-adjusted target, not a different kind of calculation. */
export function projectEducationFund(input: EducationFundInput): EducationFundProjection {
  const inflatedFutureCost = Math.round(
    input.currentCostToday * Math.pow(1 + input.educationInflationAnnual, input.yearsUntilNeeded),
  );

  const monthlyRate = annualRateToMonthly(input.expectedAnnualReturn);
  const months = Math.round(input.yearsUntilNeeded * 12);

  const projectedSavings = Math.round(
    futureValue(input.currentSavings, input.monthlyContribution, monthlyRate, months),
  );
  const requiredMonthlyContribution = Math.round(
    requiredMonthlyContributionFor(input.currentSavings, inflatedFutureCost, monthlyRate, months),
  );

  return {
    inflatedFutureCost,
    projectedSavings,
    onTrack: projectedSavings >= inflatedFutureCost,
    shortfallOrSurplus: projectedSavings - inflatedFutureCost,
    requiredMonthlyContribution,
  };
}
