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

/**
 * Months needed to reach targetFutureValue given a present value and level
 * monthly contribution — the closed-form inverse of futureValue() solved
 * for time. Returns:
 *   - 0 if the target is already met
 *   - null if it's mathematically unreachable (no contribution, no
 *     growth, and the target exceeds the present value)
 */
export function monthsToReachTarget(
  presentValue: number,
  monthlyContribution: number,
  monthlyRate: number,
  targetFutureValue: number,
): number | null {
  if (presentValue >= targetFutureValue) return 0;

  if (monthlyRate === 0) {
    if (monthlyContribution <= 0) return null;
    return (targetFutureValue - presentValue) / monthlyContribution;
  }

  if (monthlyContribution === 0) {
    if (presentValue <= 0) return null;
    return Math.log(targetFutureValue / presentValue) / Math.log(1 + monthlyRate);
  }

  // FV = x*(PV + PMT/r) - PMT/r, where x = (1+r)^n — solve for x, then n.
  const base = presentValue + monthlyContribution / monthlyRate;
  const x = (targetFutureValue + monthlyContribution / monthlyRate) / base;
  if (x <= 0) return null;
  return Math.log(x) / Math.log(1 + monthlyRate);
}
