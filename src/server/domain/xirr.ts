export interface Cashflow {
  date: Date;
  amount: number;
}

const MS_PER_YEAR = 365.25 * 24 * 60 * 60 * 1000;
const MAX_ITERATIONS = 100;
const TOLERANCE = 1e-7;

function yearsFrom(reference: Date, date: Date): number {
  return (date.getTime() - reference.getTime()) / MS_PER_YEAR;
}

function netPresentValue(cashflows: Cashflow[], rate: number, reference: Date): number {
  return cashflows.reduce(
    (sum, cf) => sum + cf.amount / Math.pow(1 + rate, yearsFrom(reference, cf.date)),
    0,
  );
}

function netPresentValueDerivative(cashflows: Cashflow[], rate: number, reference: Date): number {
  return cashflows.reduce((sum, cf) => {
    const t = yearsFrom(reference, cf.date);
    return sum - (t * cf.amount) / Math.pow(1 + rate, t + 1);
  }, 0);
}

/**
 * XIRR via Newton-Raphson. Needs at least one negative (outflow) and one
 * positive (inflow) cashflow — otherwise no rate solves the equation and
 * this returns null rather than a meaningless number.
 */
export function calculateXirr(cashflows: Cashflow[], guess = 0.1): number | null {
  if (cashflows.length < 2) return null;
  const hasInflow = cashflows.some((cf) => cf.amount > 0);
  const hasOutflow = cashflows.some((cf) => cf.amount < 0);
  if (!hasInflow || !hasOutflow) return null;

  const reference = cashflows.reduce(
    (earliest, cf) => (cf.date < earliest ? cf.date : earliest),
    cashflows[0].date,
  );

  let rate = guess;
  for (let i = 0; i < MAX_ITERATIONS; i++) {
    const value = netPresentValue(cashflows, rate, reference);
    const derivative = netPresentValueDerivative(cashflows, rate, reference);
    if (Math.abs(derivative) < 1e-10) break;

    const nextRate = rate - value / derivative;
    if (!Number.isFinite(nextRate) || nextRate <= -1) break;
    if (Math.abs(nextRate - rate) < TOLERANCE) return nextRate;
    rate = nextRate;
  }

  return Number.isFinite(rate) && rate > -1 ? rate : null;
}
