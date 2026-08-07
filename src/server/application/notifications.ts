import { buildNotifications, type Notification } from "@/server/domain/notification";
import { INSURANCE_TYPE_LABELS } from "@/server/domain/insurance";
import type { InsuranceService } from "./insurance";
import type { GoalsService } from "./goals";
import type { CashFlowService } from "./cash-flow";
import type { RetirementService } from "./retirement";

export class NotificationsService {
  constructor(
    private readonly insurance: InsuranceService,
    private readonly goals: GoalsService,
    private readonly cashFlow: CashFlowService,
    private readonly retirement: RetirementService,
  ) {}

  async getNotifications(userId: string): Promise<Notification[]> {
    const [policies, goals, healthSnapshot, retirementProjection] = await Promise.all([
      this.insurance.listPolicies(userId),
      this.goals.listGoalsWithProjection(userId),
      this.cashFlow.getFinancialHealthSnapshot(userId),
      this.retirement.getProjection(userId),
    ]);

    return buildNotifications({
      expiringPolicies: policies
        .filter((p) => p.expiryDate !== null)
        .map((p) => ({
          id: p.id,
          provider: p.provider,
          typeLabel: INSURANCE_TYPE_LABELS[p.type],
          expiryDate: p.expiryDate as string,
        })),
      behindGoals: goals.filter((g) => !g.projection.onTrack).map((g) => ({ id: g.id, name: g.name })),
      emergencyFundMonths: healthSnapshot.emergencyFundMonths,
      retirementOnTrack: retirementProjection?.onTrackForStandardFire ?? null,
    });
  }
}
