import type { MinorUnits } from "./money";
import { rupeesToMinorUnits } from "./money";

export const INSURANCE_TYPES = [
  "health",
  "term",
  "personal_accident",
  "vehicle",
  "home",
] as const;
export type InsuranceType = (typeof INSURANCE_TYPES)[number];

export const INSURANCE_TYPE_LABELS: Record<InsuranceType, string> = {
  health: "Health Insurance",
  term: "Term Life Insurance",
  personal_accident: "Personal Accident Cover",
  vehicle: "Vehicle Insurance",
  home: "Home Insurance",
};

export const PREMIUM_FREQUENCIES = ["monthly", "yearly"] as const;
export type PremiumFrequency = (typeof PREMIUM_FREQUENCIES)[number];

export interface InsurancePolicy {
  id: string;
  userId: string;
  type: InsuranceType;
  provider: string;
  coverAmount: MinorUnits;
  premiumAmount: MinorUnits;
  premiumFrequency: PremiumFrequency;
  /** Decrypted — only ever held in memory, never logged or serialized to the client unmasked. */
  policyNumber: string | null;
  expiryDate: string | null;
  isArchived: boolean;
}

export interface NewInsurancePolicyInput {
  userId: string;
  type: InsuranceType;
  provider: string;
  coverAmount: MinorUnits;
  premiumAmount: MinorUnits;
  premiumFrequency: PremiumFrequency;
  policyNumber: string | null;
  expiryDate: string | null;
}

export interface InsurancePolicyRepository {
  findByUser(userId: string): Promise<InsurancePolicy[]>;
  create(input: NewInsurancePolicyInput): Promise<InsurancePolicy>;
  archive(id: string, userId: string): Promise<void>;
}

/** Never send a full plaintext policy number to the client — mask before it leaves the server. */
export function maskPolicyNumber(policyNumber: string): string {
  const visible = policyNumber.slice(-4);
  return `•••• ${visible}`;
}

export interface CoverageGap {
  type: "term" | "health";
  recommendedCover: MinorUnits;
  existingCover: MinorUnits;
  gap: MinorUnits;
}

/**
 * Rule-of-thumb coverage recommendations — a documented convention, not
 * personalized financial or medical advice:
 *   - Term life: 10x annual income (a common financial-planning guideline).
 *   - Health: flat tiers by dependent count.
 */
export function calculateCoverageGaps(input: {
  annualIncome: MinorUnits;
  dependents: number;
  existingTermCover: MinorUnits;
  existingHealthCover: MinorUnits;
}): CoverageGap[] {
  const recommendedTerm = input.annualIncome * 10;
  const recommendedHealthRupees =
    input.dependents > 2 ? 2000000 : input.dependents > 0 ? 1500000 : 1000000;
  const recommendedHealth = rupeesToMinorUnits(recommendedHealthRupees);

  return [
    {
      type: "term",
      recommendedCover: recommendedTerm,
      existingCover: input.existingTermCover,
      gap: Math.max(0, recommendedTerm - input.existingTermCover),
    },
    {
      type: "health",
      recommendedCover: recommendedHealth,
      existingCover: input.existingHealthCover,
      gap: Math.max(0, recommendedHealth - input.existingHealthCover),
    },
  ];
}
