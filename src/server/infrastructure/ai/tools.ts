import { tool, type ToolSet } from "ai";
import { z } from "zod";
import { AccountsService } from "@/server/application/accounts";
import { CashFlowService } from "@/server/application/cash-flow";
import { InvestmentsService } from "@/server/application/investments";
import { GoalsService } from "@/server/application/goals";
import { RetirementService } from "@/server/application/retirement";
import { DocumentsService } from "@/server/application/documents";
import { DrizzleAccountRepository } from "@/server/infrastructure/db/account-repository";
import { DrizzleTransactionRepository } from "@/server/infrastructure/db/transaction-repository";
import { DrizzleIncomeSourceRepository } from "@/server/infrastructure/db/income-source-repository";
import { DrizzleHoldingRepository } from "@/server/infrastructure/db/holding-repository";
import { DrizzleInvestmentTargetRepository } from "@/server/infrastructure/db/investment-target-repository";
import { DrizzleGoalRepository } from "@/server/infrastructure/db/goal-repository";
import { DrizzleUserAssumptionsRepository } from "@/server/infrastructure/db/user-assumptions-repository";
import { DrizzleDocumentRepository } from "@/server/infrastructure/db/document-repository";
import { minorUnitsToRupees } from "@/server/domain/money";
import { ACCOUNT_TYPE_LABELS } from "@/server/domain/account";

/**
 * Every tool is scoped to one authenticated userId, fixed by the caller in
 * src/app/api/chat/route.ts — the model can never pass a different user's
 * id, because there's no userId parameter on any tool for it to set. Tools
 * call application-layer services only, never touch Drizzle directly (see
 * docs/ARCHITECTURE.md §4).
 */
export function buildAdvisorTools(userId: string): ToolSet {
  const accountsService = new AccountsService(new DrizzleAccountRepository());
  const cashFlowService = new CashFlowService(
    new DrizzleTransactionRepository(),
    new DrizzleIncomeSourceRepository(),
    new DrizzleAccountRepository(),
  );
  const investmentsService = new InvestmentsService(
    new DrizzleHoldingRepository(),
    new DrizzleInvestmentTargetRepository(),
  );
  const goalsService = new GoalsService(new DrizzleGoalRepository());
  const retirementService = new RetirementService(
    new DrizzleUserAssumptionsRepository(),
    new DrizzleAccountRepository(),
    cashFlowService,
  );
  const documentsService = new DocumentsService(new DrizzleDocumentRepository());

  return {
    getNetWorthSummary: tool({
      description:
        "Get the user's current net worth: total assets, total liabilities, and breakdown by account type.",
      inputSchema: z.object({}),
      execute: async () => {
        const summary = await accountsService.getNetWorthSummary(userId);
        return {
          netWorthRupees: minorUnitsToRupees(summary.netWorth),
          totalAssetsRupees: minorUnitsToRupees(summary.totalAssets),
          totalLiabilitiesRupees: minorUnitsToRupees(summary.totalLiabilities),
          breakdown: summary.breakdown.map((b) => ({
            type: ACCOUNT_TYPE_LABELS[b.type],
            totalRupees: minorUnitsToRupees(b.total),
          })),
        };
      },
    }),

    getCashFlowSummary: tool({
      description:
        "Get the user's monthly income, expenses, savings rate, emergency fund months, and financial health score.",
      inputSchema: z.object({}),
      execute: async () => {
        const snapshot = await cashFlowService.getFinancialHealthSnapshot(userId);
        return {
          monthlyIncomeRupees: minorUnitsToRupees(snapshot.monthlyIncome),
          monthlyExpensesRupees:
            snapshot.monthlyExpenses !== null ? minorUnitsToRupees(snapshot.monthlyExpenses) : null,
          savingsRatePercent:
            snapshot.savingsRate !== null ? Math.round(snapshot.savingsRate * 1000) / 10 : null,
          emergencyFundMonths: snapshot.emergencyFundMonths,
          financialHealthScore: snapshot.healthScore?.score ?? null,
        };
      },
    }),

    getInvestmentSummary: tool({
      description:
        "Get the user's investment portfolio: total value, unrealized gain, portfolio XIRR, and number of holdings.",
      inputSchema: z.object({}),
      execute: async () => {
        const summary = await investmentsService.getPortfolioSummary(userId);
        return {
          totalValueRupees: minorUnitsToRupees(summary.totalValue),
          unrealizedGainRupees: minorUnitsToRupees(summary.totalUnrealizedGain),
          portfolioXirrPercent:
            summary.portfolioXirr !== null ? Math.round(summary.portfolioXirr * 1000) / 10 : null,
          allocationByType: Array.from(summary.allocationByType.entries()).map(([type, value]) => ({
            type: ACCOUNT_TYPE_LABELS[type],
            valueRupees: minorUnitsToRupees(value),
          })),
        };
      },
    }),

    getGoalsSummary: tool({
      description: "Get the user's financial goals with progress and whether each is on track.",
      inputSchema: z.object({}),
      execute: async () => {
        const goals = await goalsService.listGoalsWithProjection(userId);
        return goals.map((g) => ({
          name: g.name,
          targetAmountRupees: minorUnitsToRupees(g.targetAmount),
          currentAmountRupees: minorUnitsToRupees(g.currentAmount),
          targetDate: g.targetDate,
          onTrack: g.projection.onTrack,
          monthsRemaining: g.projection.monthsRemaining,
          requiredMonthlyContributionRupees: minorUnitsToRupees(
            g.projection.requiredMonthlyContribution,
          ),
        }));
      },
    }),

    getRetirementSummary: tool({
      description:
        "Get the user's FIRE numbers (Lean/Standard/Fat/Coast), projected retirement corpus, and whether they're on track. Returns null fields if the user hasn't set up retirement assumptions yet.",
      inputSchema: z.object({}),
      execute: async () => {
        const projection = await retirementService.getProjection(userId);
        if (!projection) {
          return {
            available: false,
            reason:
              "User hasn't saved retirement assumptions yet, or has no expense data and no manual override.",
          };
        }
        return {
          available: true,
          leanFireRupees: minorUnitsToRupees(projection.fireNumbers.lean),
          standardFireRupees: minorUnitsToRupees(projection.fireNumbers.standard),
          fatFireRupees: minorUnitsToRupees(projection.fireNumbers.fat),
          coastFireRupees: minorUnitsToRupees(projection.fireNumbers.coast),
          projectedCorpusAtRetirementRupees: minorUnitsToRupees(
            projection.projectedCorpusAtRetirement,
          ),
          onTrackForStandardFire: projection.onTrackForStandardFire,
          yearsToRetirement: projection.yearsToRetirement,
        };
      },
    }),

    simulateSipIncrease: tool({
      description:
        "Simulate increasing the user's monthly SIP/investment contribution by a given amount, and estimate how many months earlier they'd reach their Standard FIRE number. Requires retirement assumptions to be saved first.",
      inputSchema: z.object({
        additionalMonthlyContributionRupees: z
          .number()
          .positive()
          .describe("The additional monthly amount in rupees, e.g. 15000 for ₹15,000/month more."),
      }),
      execute: async ({ additionalMonthlyContributionRupees }) => {
        const result = await retirementService.simulateSipIncrease(
          userId,
          Math.round(additionalMonthlyContributionRupees * 100),
        );
        if (!result) {
          return {
            available: false,
            reason: "User hasn't saved retirement assumptions yet, or has no expense data.",
          };
        }
        return {
          available: true,
          additionalMonthlyContributionRupees,
          baselineYearsToTarget:
            result.baselineMonthsToTarget !== null
              ? Math.round((result.baselineMonthsToTarget / 12) * 10) / 10
              : null,
          acceleratedYearsToTarget:
            result.acceleratedMonthsToTarget !== null
              ? Math.round((result.acceleratedMonthsToTarget / 12) * 10) / 10
              : null,
          yearsEarlier:
            result.monthsEarlier !== null ? Math.round((result.monthsEarlier / 12) * 10) / 10 : null,
        };
      },
    }),

    searchDocuments: tool({
      description:
        "Search the user's uploaded documents/statements/notes for relevant excerpts. Use this before answering questions about a specific document the user mentioned.",
      inputSchema: z.object({
        query: z.string().min(1).describe("Keywords to search for."),
      }),
      execute: async ({ query }) => {
        const results = await documentsService.search(userId, query);
        if (results.length === 0) {
          return { found: false, message: "No matching documents found." };
        }
        return {
          found: true,
          results: results.map((r) => ({
            title: r.title,
            excerpt: r.snippetParts.map((p) => p.text).join(""),
          })),
        };
      },
    }),
  };
}
