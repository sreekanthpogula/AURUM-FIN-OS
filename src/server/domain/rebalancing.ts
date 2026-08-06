import type { AccountType } from "./account";
import type { MinorUnits } from "./money";

export interface InvestmentTarget {
  assetClass: AccountType;
  targetPercent: number;
}

export interface InvestmentTargetRepository {
  findByUser(userId: string): Promise<InvestmentTarget[]>;
  /** Upsert — one target per asset class per user. */
  setTarget(userId: string, assetClass: AccountType, targetPercent: number): Promise<void>;
}

export interface RebalancingSuggestion {
  assetClass: AccountType;
  currentValue: MinorUnits;
  currentPercent: number;
  targetPercent: number;
  targetValue: MinorUnits;
  action: "buy" | "sell" | "hold";
  amount: MinorUnits;
}

/**
 * Compares current holdings value by asset class against user-set targets.
 * `currentByClass` should cover every class with holdings, even ones with
 * no target (they show as "sell" — you're holding something with no
 * target allocation, which is itself useful signal).
 */
export function calculateRebalancing(
  currentByClass: Map<AccountType, MinorUnits>,
  targets: InvestmentTarget[],
): RebalancingSuggestion[] {
  const totalValue = Array.from(currentByClass.values()).reduce((a, b) => a + b, 0);
  if (totalValue <= 0) return [];

  const targetMap = new Map(targets.map((t) => [t.assetClass, t.targetPercent]));
  const allClasses = new Set([...currentByClass.keys(), ...targetMap.keys()]);

  return Array.from(allClasses).map((assetClass) => {
    const currentValue = currentByClass.get(assetClass) ?? 0;
    const targetPercent = targetMap.get(assetClass) ?? 0;
    const currentPercent = currentValue / totalValue;
    const targetValue = Math.round(totalValue * (targetPercent / 100));
    const diff = targetValue - currentValue;

    const THRESHOLD: MinorUnits = Math.round(totalValue * 0.01); // ignore <1% drift
    const action: RebalancingSuggestion["action"] =
      Math.abs(diff) <= THRESHOLD ? "hold" : diff > 0 ? "buy" : "sell";

    return {
      assetClass,
      currentValue,
      currentPercent,
      targetPercent: targetPercent / 100,
      targetValue,
      action,
      amount: Math.abs(diff),
    };
  });
}
