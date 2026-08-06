import type {
  InsurancePolicy,
  InsurancePolicyRepository,
  NewInsurancePolicyInput,
} from "@/server/domain/insurance";
import { calculateCoverageGaps, type CoverageGap } from "@/server/domain/insurance";
import type { IncomeSourceRepository } from "@/server/domain/income";
import { forecastAnnualIncome } from "@/server/domain/income";

export class InsuranceService {
  constructor(
    private readonly policies: InsurancePolicyRepository,
    private readonly incomeSources: IncomeSourceRepository,
  ) {}

  async listPolicies(userId: string): Promise<InsurancePolicy[]> {
    const all = await this.policies.findByUser(userId);
    return all.filter((p) => !p.isArchived);
  }

  addPolicy(input: NewInsurancePolicyInput): Promise<InsurancePolicy> {
    return this.policies.create(input);
  }

  archivePolicy(id: string, userId: string): Promise<void> {
    return this.policies.archive(id, userId);
  }

  async getCoverageGaps(userId: string, dependents: number): Promise<CoverageGap[]> {
    const [policies, sources] = await Promise.all([
      this.listPolicies(userId),
      this.incomeSources.findByUser(userId),
    ]);

    const annualIncome = forecastAnnualIncome(sources);
    const existingTermCover = policies
      .filter((p) => p.type === "term")
      .reduce((sum, p) => sum + p.coverAmount, 0);
    const existingHealthCover = policies
      .filter((p) => p.type === "health")
      .reduce((sum, p) => sum + p.coverAmount, 0);

    return calculateCoverageGaps({
      annualIncome,
      dependents,
      existingTermCover,
      existingHealthCover,
    });
  }
}
