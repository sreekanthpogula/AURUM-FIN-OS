import type { AccountRepository } from "@/server/domain/account";
import type { TransactionRepository } from "@/server/domain/transaction";
import type { IncomeSourceRepository } from "@/server/domain/income";
import type { CategoryRepository } from "@/server/domain/category";
import type { HoldingRepository } from "@/server/domain/holding";
import type { InvestmentTargetRepository } from "@/server/domain/rebalancing";
import type { GoalRepository } from "@/server/domain/goal";
import type { UserAssumptionsRepository } from "@/server/domain/retirement";
import type { InsurancePolicyRepository } from "@/server/domain/insurance";
import type { DocumentRepository } from "@/server/domain/document";

export interface ExportBundle {
  exportedAt: string;
  format: "aurumos-export-v1";
  accounts: unknown;
  transactions: unknown;
  incomeSources: unknown;
  categories: unknown;
  holdings: unknown;
  investmentTargets: unknown;
  goals: unknown;
  retirementAssumptions: unknown;
  insurancePolicies: unknown;
  documents: unknown;
}

/**
 * Gathers every module's data for one user into a single exportable JSON
 * bundle. Unlike display views (which mask sensitive fields), this
 * includes plaintext insurance policy numbers deliberately — it's the
 * user explicitly downloading their own data, the same category of
 * action as viewing it in the app, not an incidental leak surface.
 */
export class ExportService {
  constructor(
    private readonly accounts: AccountRepository,
    private readonly transactions: TransactionRepository,
    private readonly incomeSources: IncomeSourceRepository,
    private readonly categories: CategoryRepository,
    private readonly holdings: HoldingRepository,
    private readonly investmentTargets: InvestmentTargetRepository,
    private readonly goals: GoalRepository,
    private readonly userAssumptions: UserAssumptionsRepository,
    private readonly insurancePolicies: InsurancePolicyRepository,
    private readonly documents: DocumentRepository,
  ) {}

  async buildExport(userId: string): Promise<ExportBundle> {
    const [
      accounts,
      transactions,
      incomeSources,
      categories,
      holdings,
      investmentTargets,
      goals,
      retirementAssumptions,
      insurancePolicies,
      documents,
    ] = await Promise.all([
      this.accounts.findByUser(userId),
      this.transactions.findByUser(userId),
      this.incomeSources.findByUser(userId),
      this.categories.findByUser(userId),
      this.holdings.findByUser(userId),
      this.investmentTargets.findByUser(userId),
      this.goals.findByUser(userId),
      this.userAssumptions.find(userId),
      this.insurancePolicies.findByUser(userId),
      this.documents.findByUser(userId),
    ]);

    return {
      exportedAt: new Date().toISOString(),
      format: "aurumos-export-v1",
      accounts,
      transactions,
      incomeSources,
      categories,
      holdings,
      investmentTargets,
      goals,
      retirementAssumptions,
      insurancePolicies,
      documents,
    };
  }
}
