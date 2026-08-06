/**
 * Shared time-value-of-money helpers used by both goals and retirement
 * projections. Operate on plain numbers — callers pass minor units in and
 * round the result at the boundary (these are linear/multiplicative ops,
 * so intermediate fractional minor units are fine to carry through).
 */

export function annualRateToMonthly(annualRate: number): number {
  return Math.pow(1 + annualRate, 1 / 12) - 1;
}

/** Future value of a present lump sum plus level monthly contributions. */
export function futureValue(
  presentValue: number,
  monthlyContribution: number,
  monthlyRate: number,
  months: number,
): number {
  if (months <= 0) return presentValue;
  if (monthlyRate === 0) return presentValue + monthlyContribution * months;
  const fvOfPresent = presentValue * Math.pow(1 + monthlyRate, months);
  const fvOfAnnuity =
    monthlyContribution * ((Math.pow(1 + monthlyRate, months) - 1) / monthlyRate);
  return fvOfPresent + fvOfAnnuity;
}

/** The level monthly contribution needed to reach targetFutureValue from presentValue. Never negative. */
export function requiredMonthlyContribution(
  presentValue: number,
  targetFutureValue: number,
  monthlyRate: number,
  months: number,
): number {
  if (months <= 0) return Math.max(0, targetFutureValue - presentValue);
  const fvOfPresent = presentValue * Math.pow(1 + monthlyRate, months);
  const remaining = targetFutureValue - fvOfPresent;
  if (remaining <= 0) return 0;
  if (monthlyRate === 0) return remaining / months;
  const annuityFactor = (Math.pow(1 + monthlyRate, months) - 1) / monthlyRate;
  return remaining / annuityFactor;
}

export function presentValueOf(futureValueAmount: number, monthlyRate: number, months: number): number {
  return futureValueAmount / Math.pow(1 + monthlyRate, months);
}
