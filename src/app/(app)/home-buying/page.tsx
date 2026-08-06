import { Home } from "lucide-react";
import { ComingSoon } from "@/components/coming-soon";

export default function HomeBuyingPage() {
  return (
    <ComingSoon
      icon={Home}
      title="Home Buying Planner"
      description="Down payment, stamp duty, EMI, rent-vs-buy analysis, affordability score, and loan comparison."
      phase="Phase 6"
    />
  );
}
