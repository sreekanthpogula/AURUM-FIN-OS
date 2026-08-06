import type { MinorUnits } from "./money";
import { annualRateToMonthly, futureValue, requiredMonthlyContribution } from "./finance-math";

export interface Goal {
  id: string;
  userId: string;
  name: string;
  targetAmount: MinorUnits;
  currentAmount: MinorUnits;
  targetDate: string;
  monthlyContribution: MinorUnits;
  expectedAnnualReturnBps: number;
}

export interface NewGoalInput {
  userId: string;
  name: string;
  targetAmount: MinorUnits;
  currentAmount: MinorUnits;
  targetDate: string;
  monthlyContribution: MinorUnits;
  expectedAnnualReturnBps: number;
}

export interface GoalRepository {
  findByUser(userId: string): Promise<Goal[]>;
  create(input: NewGoalInput): Promise<Goal>;
  updateProgress(id: string, userId: string, currentAmount: MinorUnits): Promise<Goal>;
  delete(id: string, userId: string): Promise<void>;
}

export function monthsBetween(from: Date, to: Date): number {
  const months = (to.getFullYear() - from.getFullYear()) * 12 + (to.getMonth() - from.getMonth());
  return Math.max(0, months);
}

export interface GoalProjection {
  monthsRemaining: number;
  projectedValue: MinorUnits;
  onTrack: boolean;
  /** projectedValue - targetAmount: positive = surplus, negative = shortfall. */
  shortfallOrSurplus: MinorUnits;
  /** What the monthly contribution would need to be to land exactly on target. */
  requiredMonthlyContribution: MinorUnits;
}

/**
 * Deterministic projection only — no Monte Carlo "probability of
 * success" (docs/ROADMAP.md Phase 4 explicitly defers that until the
 * deterministic version is trusted). "onTrack" is a plain boolean, not a
 * fabricated confidence percentage.
 */
export function projectGoal(goal: Goal, asOf: Date = new Date()): GoalProjection {
  const monthsRemaining = monthsBetween(asOf, new Date(goal.targetDate));
  const monthlyRate = annualRateToMonthly(goal.expectedAnnualReturnBps / 10000);

  const projectedValue = Math.round(
    futureValue(goal.currentAmount, goal.monthlyContribution, monthlyRate, monthsRemaining),
  );
  const requiredContribution = Math.round(
    requiredMonthlyContribution(goal.currentAmount, goal.targetAmount, monthlyRate, monthsRemaining),
  );

  return {
    monthsRemaining,
    projectedValue,
    onTrack: projectedValue >= goal.targetAmount,
    shortfallOrSurplus: projectedValue - goal.targetAmount,
    requiredMonthlyContribution: requiredContribution,
  };
}
