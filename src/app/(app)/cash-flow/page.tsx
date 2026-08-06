import { ArrowRightLeft } from "lucide-react";
import { ComingSoon } from "@/components/coming-soon";

export default function CashFlowPage() {
  return (
    <ComingSoon
      icon={ArrowRightLeft}
      title="Income, Expenses & Cash Flow"
      description="Transaction entry, auto-categorization, income forecasting, savings rate, and your financial health score."
      phase="Phase 2"
    />
  );
}
