import { PiggyBank } from "lucide-react";
import { ComingSoon } from "@/components/coming-soon";

export default function RetirementPage() {
  return (
    <ComingSoon
      icon={PiggyBank}
      title="Retirement (FIRE)"
      description="FIRE number, Lean/Fat/Coast variants, retirement corpus projection, inflation-adjusted withdrawal planning."
      phase="Phase 4"
    />
  );
}
