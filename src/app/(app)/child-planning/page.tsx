import { Baby } from "lucide-react";
import { ComingSoon } from "@/components/coming-soon";

export default function ChildPlanningPage() {
  return (
    <ComingSoon
      icon={Baby}
      title="Child Planning"
      description="Inflation-adjusted education fund projection, health cost planning, and the SIP goal to get there."
      phase="Phase 6"
    />
  );
}
