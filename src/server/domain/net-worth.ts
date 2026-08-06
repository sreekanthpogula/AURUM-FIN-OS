import type { Account, AccountType } from "./account";
import { LIABILITY_ACCOUNT_TYPES, signedBalance } from "./account";
import type { MinorUnits } from "./money";
import type { AccountSnapshotRow } from "./snapshot";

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

export interface NetWorthHistoryPoint {
  /** ISO date string (YYYY-MM-DD). */
  date: string;
  netWorth: MinorUnits;
}

/** Aggregates per-account daily snapshots into a daily net worth series. */
export function buildNetWorthHistory(
  rows: AccountSnapshotRow[],
): NetWorthHistoryPoint[] {
  const byDate = new Map<string, MinorUnits>();

  for (const row of rows) {
    const signed = LIABILITY_ACCOUNT_TYPES.has(row.accountType)
      ? -Math.abs(row.balance)
      : row.balance;
    byDate.set(row.date, (byDate.get(row.date) ?? 0) + signed);
  }

  return Array.from(byDate.entries())
    .map(([date, netWorth]) => ({ date, netWorth }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

export interface NetWorthChange {
  absolute: MinorUnits;
  /** null when the reference point was zero — a percent change is undefined. */
  percent: number | null;
}

/**
 * Change from the closest history point at least `days` old to the latest
 * point. Returns null when there's no point old enough yet — an honest
 * "not enough history" rather than a fabricated number.
 */
export function calculateChangeOverDays(
  history: NetWorthHistoryPoint[],
  days: number,
): NetWorthChange | null {
  if (history.length < 2) return null;

  const latest = history[history.length - 1];
  const cutoff = new Date(latest.date);
  cutoff.setUTCDate(cutoff.getUTCDate() - days);

  let reference: NetWorthHistoryPoint | null = null;
  for (const point of history) {
    if (new Date(point.date) <= cutoff) {
      reference = point;
    } else {
      break;
    }
  }
  if (!reference || reference === latest) return null;

  const absolute = latest.netWorth - reference.netWorth;
  const percent =
    reference.netWorth !== 0 ? absolute / Math.abs(reference.netWorth) : null;
  return { absolute, percent };
}
