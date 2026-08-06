/**
 * Money is always an integer count of minor units (paise for INR).
 * Never represent an amount as a float — see docs/ARCHITECTURE.md §5.
 */
export type MinorUnits = number;

export function rupeesToMinorUnits(rupees: number): MinorUnits {
  return Math.round(rupees * 100);
}

export function minorUnitsToRupees(minorUnits: MinorUnits): number {
  return minorUnits / 100;
}

export function formatInr(minorUnits: MinorUnits): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(minorUnitsToRupees(minorUnits));
}
