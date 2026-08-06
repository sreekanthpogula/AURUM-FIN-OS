import type { AccountType } from "@/server/domain/account";
import type {
  Holding,
  HoldingRepository,
  NewHoldingInput,
} from "@/server/domain/holding";
import {
  costBasis,
  currentValue,
  holdingCagr,
  unrealizedGain,
  unrealizedGainPercent,
} from "@/server/domain/holding";
import type { MinorUnits } from "@/server/domain/money";
import {
  calculateRebalancing,
  type InvestmentTarget,
  type InvestmentTargetRepository,
  type RebalancingSuggestion,
} from "@/server/domain/rebalancing";
import { calculateXirr } from "@/server/domain/xirr";

export interface HoldingWithMetrics extends Holding {
  currentValue: MinorUnits;
  costBasis: MinorUnits;
  unrealizedGain: MinorUnits;
  unrealizedGainPercent: number | null;
  cagr: number | null;
}

export interface PortfolioSummary {
  totalValue: MinorUnits;
  totalCostBasis: MinorUnits;
  totalUnrealizedGain: MinorUnits;
  portfolioXirr: number | null;
  allocationByType: Map<AccountType, MinorUnits>;
}

export class InvestmentsService {
  constructor(
    private readonly holdings: HoldingRepository,
    private readonly targets: InvestmentTargetRepository,
  ) {}

  async listHoldingsWithMetrics(userId: string): Promise<HoldingWithMetrics[]> {
    const holdings = await this.holdings.findByUser(userId);
    return holdings
      .filter((h) => !h.isArchived)
      .map((holding) => ({
        ...holding,
        currentValue: currentValue(holding),
        costBasis: costBasis(holding),
        unrealizedGain: unrealizedGain(holding),
        unrealizedGainPercent: unrealizedGainPercent(holding),
        cagr: holdingCagr(holding),
      }));
  }

  addHolding(input: NewHoldingInput) {
    return this.holdings.create(input);
  }

  updateNav(id: string, userId: string, currentNav: MinorUnits) {
    return this.holdings.updateNav(id, userId, currentNav);
  }

  archiveHolding(id: string, userId: string) {
    return this.holdings.archive(id, userId);
  }

  async getPortfolioSummary(userId: string): Promise<PortfolioSummary> {
    const holdings = await this.listHoldingsWithMetrics(userId);

    const allocationByType = new Map<AccountType, MinorUnits>();
    let totalValue = 0;
    let totalCostBasis = 0;

    for (const holding of holdings) {
      totalValue += holding.currentValue;
      totalCostBasis += holding.costBasis;
      allocationByType.set(
        holding.accountType,
        (allocationByType.get(holding.accountType) ?? 0) + holding.currentValue,
      );
    }

    const cashflows = holdings.map((h) => ({
      date: new Date(h.purchaseDate),
      amount: -h.costBasis,
    }));
    if (holdings.length > 0 && totalValue > 0) {
      cashflows.push({ date: new Date(), amount: totalValue });
    }
    const portfolioXirr = calculateXirr(cashflows);

    return {
      totalValue,
      totalCostBasis,
      totalUnrealizedGain: totalValue - totalCostBasis,
      portfolioXirr,
      allocationByType,
    };
  }

  async getTargets(userId: string): Promise<InvestmentTarget[]> {
    return this.targets.findByUser(userId);
  }

  setTarget(userId: string, assetClass: AccountType, targetPercent: number) {
    return this.targets.setTarget(userId, assetClass, targetPercent);
  }

  async getRebalancingSuggestions(userId: string): Promise<RebalancingSuggestion[]> {
    const [summary, targets] = await Promise.all([
      this.getPortfolioSummary(userId),
      this.targets.findByUser(userId),
    ]);
    return calculateRebalancing(summary.allocationByType, targets);
  }
}
