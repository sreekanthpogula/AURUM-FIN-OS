import { TrendingUp } from "lucide-react";
import { ComingSoon } from "@/components/coming-soon";

export default function InvestmentsPage() {
  return (
    <ComingSoon
      icon={TrendingUp}
      title="Investments"
      description="Holdings, XIRR, CAGR, allocation vs. target, and rebalancing suggestions across mutual funds, stocks, ETFs, and gold."
      phase="Phase 3"
    />
  );
}
