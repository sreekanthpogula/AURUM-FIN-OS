import type { Account, AccountType } from "./account";
import { signedBalance } from "./account";
import type { MinorUnits } from "./money";

export interface NetWorthBreakdownItem {
  type: AccountType;
  total: MinorUnits;
}

export interface NetWorthSummary {
  netWorth: MinorUnits;
  totalAssets: MinorUnits;
  totalLiabilities: MinorUnits;
  breakdown: NetWorthBreakdownItem[];
}

/** Pure calculation — no I/O, no framework. Fully unit-testable. */
export function calculateNetWorth(accounts: Account[]): NetWorthSummary {
  const byType = new Map<AccountType, MinorUnits>();
  let totalAssets = 0;
  let totalLiabilities = 0;

  for (const account of accounts) {
    if (account.isArchived) continue;
    const signed = signedBalance(account);
    byType.set(account.type, (byType.get(account.type) ?? 0) + signed);
    if (signed >= 0) {
      totalAssets += signed;
    } else {
      totalLiabilities += Math.abs(signed);
    }
  }

  const breakdown = Array.from(byType.entries()).map(([type, total]) => ({
    type,
    total,
  }));

  return {
    netWorth: totalAssets - totalLiabilities,
    totalAssets,
    totalLiabilities,
    breakdown,
  };
}

/** CAGR between two net worth points, in years. */
export function calculateCagr(
  startValue: MinorUnits,
  endValue: MinorUnits,
  years: number,
): number | null {
  if (startValue <= 0 || years <= 0) return null;
  return Math.pow(endValue / startValue, 1 / years) - 1;
}
