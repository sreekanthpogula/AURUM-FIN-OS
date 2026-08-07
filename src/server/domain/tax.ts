import type { MinorUnits } from "./money";
import { minorUnitsToRupees, rupeesToMinorUnits } from "./money";

/**
 * ⚠️ Indian income tax law changes almost every Union Budget. These are
 * FY2025-26 (AY2026-27) slabs per Budget 2025 (effective April 2025) —
 * verify against the current year's law (or a CA) before relying on this
 * for a real filing. This is planning guidance, not tax advice.
 */
export type TaxRegime = "old" | "new";

interface Slab {
  upToRupees: number | null;
  rate: number;
}

const NEW_REGIME_SLABS: Slab[] = [
  { upToRupees: 400_000, rate: 0 },
  { upToRupees: 800_000, rate: 0.05 },
  { upToRupees: 1_200_000, rate: 0.1 },
  { upToRupees: 1_600_000, rate: 0.15 },
  { upToRupees: 2_000_000, rate: 0.2 },
  { upToRupees: 2_400_000, rate: 0.25 },
  { upToRupees: null, rate: 0.3 },
];

const OLD_REGIME_SLABS: Slab[] = [
  { upToRupees: 250_000, rate: 0 },
  { upToRupees: 500_000, rate: 0.05 },
  { upToRupees: 1_000_000, rate: 0.2 },
  { upToRupees: null, rate: 0.3 },
];

const NEW_REGIME_STANDARD_DEDUCTION_RUPEES = 75_000;
const OLD_REGIME_STANDARD_DEDUCTION_RUPEES = 50_000;
const SECTION_80C_CAP_RUPEES = 150_000;
const SECTION_80CCD1B_CAP_RUPEES = 50_000; // additional NPS, old regime only
const CESS_RATE = 0.04; // Health & Education Cess, both regimes

function calculateSlabTax(taxableIncomeRupees: number, slabs: Slab[]): number {
  let tax = 0;
  let lowerBound = 0;
  for (const slab of slabs) {
    const upperBound = slab.upToRupees ?? Infinity;
    if (taxableIncomeRupees > lowerBound) {
      tax += (Math.min(taxableIncomeRupees, upperBound) - lowerBound) * slab.rate;
    }
    lowerBound = upperBound;
  }
  return tax;
}

/**
 * Section 87A rebate makes tax fully nil below the threshold. Simplified:
 * doesn't model marginal relief for income just above the threshold
 * (a small band where the rebate phases out rather than cutting off).
 */
function calculateRebate(taxableIncomeRupees: number, taxBeforeCessRupees: number, regime: TaxRegime): number {
  const threshold = regime === "new" ? 1_200_000 : 500_000;
  return taxableIncomeRupees <= threshold ? taxBeforeCessRupees : 0;
}

export interface OldRegimeDeductions {
  section80C: MinorUnits;
  section80D: MinorUnits;
  section80CCD1B: MinorUnits;
  otherDeductions: MinorUnits;
}

export interface TaxRegimeResult {
  regime: TaxRegime;
  taxableIncome: MinorUnits;
  taxBeforeCess: MinorUnits;
  rebate: MinorUnits;
  cess: MinorUnits;
  totalTax: MinorUnits;
}

export function calculateNewRegimeTax(annualGrossIncome: MinorUnits): TaxRegimeResult {
  const grossRupees = minorUnitsToRupees(annualGrossIncome);
  const taxableIncomeRupees = Math.max(0, grossRupees - NEW_REGIME_STANDARD_DEDUCTION_RUPEES);
  const taxBeforeCessRupees = calculateSlabTax(taxableIncomeRupees, NEW_REGIME_SLABS);
  const rebateRupees = calculateRebate(taxableIncomeRupees, taxBeforeCessRupees, "new");
  const afterRebate = taxBeforeCessRupees - rebateRupees;
  const cessRupees = afterRebate * CESS_RATE;

  return {
    regime: "new",
    taxableIncome: rupeesToMinorUnits(taxableIncomeRupees),
    taxBeforeCess: rupeesToMinorUnits(taxBeforeCessRupees),
    rebate: rupeesToMinorUnits(rebateRupees),
    cess: rupeesToMinorUnits(cessRupees),
    totalTax: rupeesToMinorUnits(afterRebate + cessRupees),
  };
}

export function calculateOldRegimeTax(
  annualGrossIncome: MinorUnits,
  deductions: OldRegimeDeductions,
): TaxRegimeResult {
  const grossRupees = minorUnitsToRupees(annualGrossIncome);
  const deductionTotalRupees =
    Math.min(minorUnitsToRupees(deductions.section80C), SECTION_80C_CAP_RUPEES) +
    minorUnitsToRupees(deductions.section80D) +
    Math.min(minorUnitsToRupees(deductions.section80CCD1B), SECTION_80CCD1B_CAP_RUPEES) +
    minorUnitsToRupees(deductions.otherDeductions);

  const taxableIncomeRupees = Math.max(
    0,
    grossRupees - OLD_REGIME_STANDARD_DEDUCTION_RUPEES - deductionTotalRupees,
  );
  const taxBeforeCessRupees = calculateSlabTax(taxableIncomeRupees, OLD_REGIME_SLABS);
  const rebateRupees = calculateRebate(taxableIncomeRupees, taxBeforeCessRupees, "old");
  const afterRebate = taxBeforeCessRupees - rebateRupees;
  const cessRupees = afterRebate * CESS_RATE;

  return {
    regime: "old",
    taxableIncome: rupeesToMinorUnits(taxableIncomeRupees),
    taxBeforeCess: rupeesToMinorUnits(taxBeforeCessRupees),
    rebate: rupeesToMinorUnits(rebateRupees),
    cess: rupeesToMinorUnits(cessRupees),
    totalTax: rupeesToMinorUnits(afterRebate + cessRupees),
  };
}

export interface TaxComparisonResult {
  oldRegime: TaxRegimeResult;
  newRegime: TaxRegimeResult;
  recommended: TaxRegime;
  savings: MinorUnits;
}

export function compareTaxRegimes(
  annualGrossIncome: MinorUnits,
  oldRegimeDeductions: OldRegimeDeductions,
): TaxComparisonResult {
  const oldRegime = calculateOldRegimeTax(annualGrossIncome, oldRegimeDeductions);
  const newRegime = calculateNewRegimeTax(annualGrossIncome);
  const recommended: TaxRegime = newRegime.totalTax <= oldRegime.totalTax ? "new" : "old";
  return {
    oldRegime,
    newRegime,
    recommended,
    savings: Math.abs(oldRegime.totalTax - newRegime.totalTax),
  };
}

export function calculate80CRoomRemaining(utilized: MinorUnits): MinorUnits {
  return Math.max(0, rupeesToMinorUnits(SECTION_80C_CAP_RUPEES) - utilized);
}

/** 25,000 for self+family under 60; +25,000 more (50,000 total) if parents' cover is also under 60, or +50,000 (75,000 total) if parents are senior citizens. */
export function calculate80DRoomRemaining(
  utilized: MinorUnits,
  hasParentsCover: boolean,
  parentsAreSeniorCitizens: boolean,
): MinorUnits {
  let capRupees = 25_000;
  if (hasParentsCover) capRupees += parentsAreSeniorCitizens ? 50_000 : 25_000;
  return Math.max(0, rupeesToMinorUnits(capRupees) - utilized);
}

export interface CapitalGainsInput {
  equityLongTermGains: MinorUnits;
  equityShortTermGains: MinorUnits;
}

export interface CapitalGainsResult {
  ltcgExemptionUsed: MinorUnits;
  ltcgTax: MinorUnits;
  stcgTax: MinorUnits;
  totalCapitalGainsTax: MinorUnits;
}

/** Equity LTCG (>=12mo holding): 12.5% above a ₹1.25L/year exemption. Equity STCG (<12mo): 20%. Post-Budget-2024 rates. */
export function calculateCapitalGainsTax(input: CapitalGainsInput): CapitalGainsResult {
  const LTCG_EXEMPTION = rupeesToMinorUnits(125_000);
  const ltcgExemptionUsed = Math.min(input.equityLongTermGains, LTCG_EXEMPTION);
  const taxableLtcg = Math.max(0, input.equityLongTermGains - LTCG_EXEMPTION);
  const ltcgTax = Math.round(taxableLtcg * 0.125);
  const stcgTax = Math.round(input.equityShortTermGains * 0.2);

  return {
    ltcgExemptionUsed,
    ltcgTax,
    stcgTax,
    totalCapitalGainsTax: ltcgTax + stcgTax,
  };
}

export interface AdvanceTaxInstallment {
  label: string;
  dueDate: string;
  cumulativePercent: number;
  installmentAmount: MinorUnits;
  cumulativeAmount: MinorUnits;
}

const ADVANCE_TAX_MILESTONES = [
  { label: "1st installment", month: 6, day: 15, monthName: "Jun", percent: 0.15 },
  { label: "2nd installment", month: 9, day: 15, monthName: "Sep", percent: 0.45 },
  { label: "3rd installment", month: 12, day: 15, monthName: "Dec", percent: 0.75 },
  { label: "4th installment", month: 3, day: 15, monthName: "Mar", percent: 1.0 },
] as const;

/** Standard advance tax schedule (15/45/75/100% cumulative by Jun 15/Sep 15/Dec 15/Mar 15). Applies when estimated annual tax exceeds ₹10,000. */
export function calculateAdvanceTaxSchedule(
  totalTaxLiability: MinorUnits,
  financialYearStartCalendarYear: number,
): AdvanceTaxInstallment[] {
  let previousCumulative = 0;
  return ADVANCE_TAX_MILESTONES.map((milestone) => {
    const year = milestone.month === 3 ? financialYearStartCalendarYear + 1 : financialYearStartCalendarYear;
    const cumulativeAmount = Math.round(totalTaxLiability * milestone.percent);
    const installmentAmount = cumulativeAmount - previousCumulative;
    previousCumulative = cumulativeAmount;
    return {
      label: milestone.label,
      dueDate: `${milestone.day} ${milestone.monthName} ${year}`,
      cumulativePercent: milestone.percent,
      installmentAmount,
      cumulativeAmount,
    };
  });
}
