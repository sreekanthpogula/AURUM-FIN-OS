import type { MinorUnits } from "./money";

/** Standard reducing-balance EMI formula. monthlyRate is a plain rate (annualRate/12), not effective-annual — matches how Indian home loan EMIs are actually quoted. */
export function calculateEmi(principal: MinorUnits, monthlyRate: number, months: number): MinorUnits {
  if (months <= 0) return principal;
  if (monthlyRate === 0) return Math.round(principal / months);
  const factor = Math.pow(1 + monthlyRate, months);
  return Math.round((principal * monthlyRate * factor) / (factor - 1));
}

/** Inverse of calculateEmi — the loan principal a given max EMI can support. */
export function calculateMaxLoanForEmi(maxEmi: MinorUnits, monthlyRate: number, months: number): MinorUnits {
  if (months <= 0) return maxEmi;
  if (monthlyRate === 0) return maxEmi * months;
  const factor = Math.pow(1 + monthlyRate, months);
  return Math.round((maxEmi * (factor - 1)) / (monthlyRate * factor));
}

export interface StampDutyEstimate {
  stampDuty: MinorUnits;
  registration: MinorUnits;
  total: MinorUnits;
}

/**
 * Stamp duty is set by each Indian state (typically 5-7%) and registration
 * is usually ~1% — these defaults are a documented approximation, not a
 * specific state's actual rate. Always verify against your state's rate
 * before relying on this for a real transaction.
 */
export function estimateStampDutyAndRegistration(
  propertyPrice: MinorUnits,
  stampDutyRate = 0.06,
  registrationRate = 0.01,
): StampDutyEstimate {
  const stampDuty = Math.round(propertyPrice * stampDutyRate);
  const registration = Math.round(propertyPrice * registrationRate);
  return { stampDuty, registration, total: stampDuty + registration };
}

export interface AffordabilityResult {
  maxAffordableEmi: MinorUnits;
  emiToIncomeRatio: number;
  rating: "comfortable" | "manageable" | "stretched" | "unaffordable";
}

/**
 * Common lending-industry guideline: total EMIs shouldn't exceed ~40% of
 * monthly income. Below 30% is comfortable, 30-40% manageable, 40-50%
 * stretched, above 50% considered unaffordable by most lenders too.
 */
export function assessAffordability(
  monthlyIncome: MinorUnits,
  proposedEmi: MinorUnits,
  existingEmis: MinorUnits = 0,
): AffordabilityResult {
  const totalEmi = proposedEmi + existingEmis;
  const ratio = monthlyIncome > 0 ? totalEmi / monthlyIncome : Infinity;
  const rating: AffordabilityResult["rating"] =
    ratio <= 0.3 ? "comfortable" : ratio <= 0.4 ? "manageable" : ratio <= 0.5 ? "stretched" : "unaffordable";

  return {
    maxAffordableEmi: Math.round(monthlyIncome * 0.4) - existingEmis,
    emiToIncomeRatio: ratio,
    rating,
  };
}

export interface RentVsBuyInput {
  propertyPrice: MinorUnits;
  downPaymentPercent: number;
  loanAnnualRate: number;
  loanTenureYears: number;
  monthlyRent: MinorUnits;
  monthlyMaintenance: MinorUnits;
  propertyAppreciationAnnual: number;
  investmentReturnAnnual: number;
  rentIncreaseAnnual: number;
  horizonYears: number;
  stampDutyRate?: number;
  registrationRate?: number;
}

export interface RentVsBuyResult {
  buyNetWorth: MinorUnits;
  rentNetWorth: MinorUnits;
  recommendation: "buy" | "rent";
  difference: MinorUnits;
  monthlyEmi: MinorUnits;
  upfrontCost: MinorUnits;
}

/**
 * Compares net worth after `horizonYears` under each choice:
 *   - Buy: home equity (appreciated property value minus remaining loan).
 *   - Rent: down payment + upfront costs, plus whatever the EMI+maintenance
 *     exceeds rent by each month, invested at investmentReturnAnnual.
 * Simulated month-by-month rather than closed-form — easier to verify
 * correct and to extend later (e.g. property tax) than a combined formula.
 */
export function compareRentVsBuy(input: RentVsBuyInput): RentVsBuyResult {
  const stampDutyRate = input.stampDutyRate ?? 0.06;
  const registrationRate = input.registrationRate ?? 0.01;

  const downPayment = Math.round(input.propertyPrice * input.downPaymentPercent);
  const loanPrincipal = input.propertyPrice - downPayment;
  const { total: upfrontExtras } = estimateStampDutyAndRegistration(
    input.propertyPrice,
    stampDutyRate,
    registrationRate,
  );
  const upfrontCost = downPayment + upfrontExtras;

  const monthlyLoanRate = input.loanAnnualRate / 12;
  const loanMonths = input.loanTenureYears * 12;
  const monthlyEmi = calculateEmi(loanPrincipal, monthlyLoanRate, loanMonths);
  const monthlyInvestReturn = input.investmentReturnAnnual / 12;

  let loanBalance = loanPrincipal;
  let investedSavings = upfrontCost;
  let currentRent = input.monthlyRent;
  const horizonMonths = input.horizonYears * 12;

  for (let month = 1; month <= horizonMonths; month++) {
    if (loanBalance > 0) {
      const interestPortion = loanBalance * monthlyLoanRate;
      const principalPortion = Math.min(loanBalance, monthlyEmi - interestPortion);
      loanBalance = Math.max(0, loanBalance - principalPortion);
    }

    const stillPayingLoan = month <= loanMonths;
    const buyingMonthlyCost = (stillPayingLoan ? monthlyEmi : 0) + input.monthlyMaintenance;
    const monthlyDifference = Math.max(0, buyingMonthlyCost - currentRent);

    investedSavings = investedSavings * (1 + monthlyInvestReturn) + monthlyDifference;

    if (month % 12 === 0) currentRent = Math.round(currentRent * (1 + input.rentIncreaseAnnual));
  }

  const propertyValueAtHorizon =
    input.propertyPrice * Math.pow(1 + input.propertyAppreciationAnnual, input.horizonYears);
  const buyNetWorth = Math.round(propertyValueAtHorizon - loanBalance);
  const rentNetWorth = Math.round(investedSavings);

  return {
    buyNetWorth,
    rentNetWorth,
    recommendation: buyNetWorth > rentNetWorth ? "buy" : "rent",
    difference: Math.abs(buyNetWorth - rentNetWorth),
    monthlyEmi,
    upfrontCost,
  };
}
