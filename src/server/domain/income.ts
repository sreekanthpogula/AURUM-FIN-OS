import type { MinorUnits } from "./money";

export const INCOME_TYPES = [
  "salary",
  "bonus",
  "rsu",
  "esop",
  "freelance",
  "dividend",
  "rental",
  "interest",
  "other",
] as const;
export type IncomeType = (typeof INCOME_TYPES)[number];

export const INCOME_TYPE_LABELS: Record<IncomeType, string> = {
  salary: "Salary",
  bonus: "Bonus",
  rsu: "RSUs",
  esop: "ESOPs",
  freelance: "Freelancing",
  dividend: "Dividends",
  rental: "Rental Income",
  interest: "Interest",
  other: "Other",
};

export const INCOME_FREQUENCIES = ["monthly", "yearly", "one_time"] as const;
export type IncomeFrequency = (typeof INCOME_FREQUENCIES)[number];

export interface IncomeSource {
  id: string;
  userId: string;
  name: string;
  type: IncomeType;
  amount: MinorUnits;
  frequency: IncomeFrequency;
  startDate: string;
  isActive: boolean;
}

export interface NewIncomeSourceInput {
  userId: string;
  name: string;
  type: IncomeType;
  amount: MinorUnits;
  frequency: IncomeFrequency;
  startDate: string;
}

export interface IncomeSourceRepository {
  findByUser(userId: string): Promise<IncomeSource[]>;
  create(input: NewIncomeSourceInput): Promise<IncomeSource>;
  setActive(id: string, userId: string, isActive: boolean): Promise<void>;
}

/** Normalizes any frequency to its monthly-equivalent amount. One-time
 * income has no ongoing monthly equivalent — it contributes 0. */
export function monthlyEquivalent(source: Pick<IncomeSource, "amount" | "frequency">): MinorUnits {
  switch (source.frequency) {
    case "monthly":
      return source.amount;
    case "yearly":
      return Math.round(source.amount / 12);
    case "one_time":
      return 0;
  }
}

export function annualEquivalent(source: Pick<IncomeSource, "amount" | "frequency">): MinorUnits {
  switch (source.frequency) {
    case "monthly":
      return source.amount * 12;
    case "yearly":
      return source.amount;
    case "one_time":
      return 0;
  }
}

/** Forecast yearly income from all active recurring sources. */
export function forecastAnnualIncome(sources: IncomeSource[]): MinorUnits {
  return sources
    .filter((source) => source.isActive)
    .reduce((total, source) => total + annualEquivalent(source), 0);
}

export function forecastMonthlyIncome(sources: IncomeSource[]): MinorUnits {
  return sources
    .filter((source) => source.isActive)
    .reduce((total, source) => total + monthlyEquivalent(source), 0);
}
