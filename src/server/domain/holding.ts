import type { AccountType } from "./account";
import type { MinorUnits } from "./money";
import { calculateCagr } from "./net-worth";

export interface Holding {
  id: string;
  userId: string;
  accountId: string;
  accountType: AccountType;
  name: string;
  /** Fractional (mutual fund units) — see docs/ARCHITECTURE.md §5 on why this isn't an integer minor-unit value. */
  units: number;
  avgCostPerUnit: MinorUnits;
  currentNav: MinorUnits;
  purchaseDate: string;
  isArchived: boolean;
}

export interface NewHoldingInput {
  userId: string;
  accountId: string;
  name: string;
  units: number;
  avgCostPerUnit: MinorUnits;
  currentNav: MinorUnits;
  purchaseDate: string;
}

export interface HoldingRepository {
  findByUser(userId: string): Promise<Holding[]>;
  create(input: NewHoldingInput): Promise<Holding>;
  updateNav(id: string, userId: string, currentNav: MinorUnits): Promise<Holding>;
  archive(id: string, userId: string): Promise<void>;
}

export function currentValue(holding: Pick<Holding, "units" | "currentNav">): MinorUnits {
  return Math.round(holding.units * holding.currentNav);
}

export function costBasis(holding: Pick<Holding, "units" | "avgCostPerUnit">): MinorUnits {
  return Math.round(holding.units * holding.avgCostPerUnit);
}

export function unrealizedGain(
  holding: Pick<Holding, "units" | "currentNav" | "avgCostPerUnit">,
): MinorUnits {
  return currentValue(holding) - costBasis(holding);
}

export function unrealizedGainPercent(
  holding: Pick<Holding, "units" | "currentNav" | "avgCostPerUnit">,
): number | null {
  const basis = costBasis(holding);
  if (basis <= 0) return null;
  return unrealizedGain(holding) / basis;
}

/** Point-to-point CAGR from purchase date to now — see docs/ROADMAP.md Phase 3
 * on why per-holding XIRR would need a full purchase-lot ledger this MVP doesn't have. */
export function holdingCagr(
  holding: Pick<Holding, "units" | "currentNav" | "avgCostPerUnit" | "purchaseDate">,
  asOf: Date = new Date(),
): number | null {
  const purchaseDate = new Date(holding.purchaseDate);
  const years = (asOf.getTime() - purchaseDate.getTime()) / (365.25 * 24 * 60 * 60 * 1000);
  return calculateCagr(costBasis(holding), currentValue(holding), years);
}

/**
 * Static risk-level lookup — a documented simplification, not a real risk
 * model. Real per-holding risk depends on the specific fund/stock, which
 * this MVP doesn't fetch data for.
 */
export const RISK_BY_ACCOUNT_TYPE: Partial<Record<AccountType, "Low" | "Medium" | "High">> = {
  stock: "High",
  crypto: "High",
  mutual_fund: "Medium",
  nps: "Medium",
  real_estate: "Medium",
  gold: "Low",
  epf: "Low",
  ppf: "Low",
};
