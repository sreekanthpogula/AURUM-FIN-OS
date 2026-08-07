export type NotificationSeverity = "info" | "warning" | "critical";

export interface Notification {
  id: string;
  severity: NotificationSeverity;
  title: string;
  description: string;
  href: string;
}

const EXPIRY_WARNING_DAYS = 30;
const LOW_EMERGENCY_FUND_MONTHS = 3;

export interface NotificationInputs {
  expiringPolicies: { id: string; provider: string; typeLabel: string; expiryDate: string }[];
  behindGoals: { id: string; name: string }[];
  emergencyFundMonths: number | null;
  retirementOnTrack: boolean | null;
}

function daysUntil(dateString: string, now: Date): number {
  const target = new Date(dateString);
  return Math.ceil((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
}

/** Pure — every notification here is derived from data that already exists, never fabricated. */
export function buildNotifications(input: NotificationInputs, now: Date = new Date()): Notification[] {
  const notifications: Notification[] = [];

  for (const policy of input.expiringPolicies) {
    const days = daysUntil(policy.expiryDate, now);
    if (days <= EXPIRY_WARNING_DAYS) {
      notifications.push({
        id: `policy-expiry-${policy.id}`,
        severity: days <= 7 ? "critical" : "warning",
        title: `${policy.typeLabel} expiring ${days <= 0 ? "today or overdue" : `in ${days} days`}`,
        description: `${policy.provider} policy — renew before it lapses.`,
        href: "/insurance",
      });
    }
  }

  for (const goal of input.behindGoals) {
    notifications.push({
      id: `goal-behind-${goal.id}`,
      severity: "info",
      title: `"${goal.name}" is behind schedule`,
      description: "At the current contribution, this goal won't hit its target on time.",
      href: "/goals",
    });
  }

  if (input.emergencyFundMonths !== null && input.emergencyFundMonths < LOW_EMERGENCY_FUND_MONTHS) {
    notifications.push({
      id: "low-emergency-fund",
      severity: "warning",
      title: "Emergency fund is low",
      description: `Only ${input.emergencyFundMonths.toFixed(1)} months of expenses in cash/bank — most guidance suggests 6.`,
      href: "/cash-flow",
    });
  }

  if (input.retirementOnTrack === false) {
    notifications.push({
      id: "retirement-off-track",
      severity: "info",
      title: "Retirement projection is behind Standard FIRE",
      description: "Consider increasing your monthly contribution or adjusting your retirement age.",
      href: "/retirement",
    });
  }

  const severityRank: Record<NotificationSeverity, number> = { critical: 0, warning: 1, info: 2 };
  return notifications.sort((a, b) => severityRank[a.severity] - severityRank[b.severity]);
}
