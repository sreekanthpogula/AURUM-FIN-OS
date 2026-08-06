import { Target } from "lucide-react";
import { ComingSoon } from "@/components/coming-soon";

export default function GoalsPage() {
  return (
    <ComingSoon
      icon={Target}
      title="Goals"
      description="Timeline, probability of success, and monthly contribution tracking for every goal — home, car, emergency fund, child education, and more."
      phase="Phase 4"
    />
  );
}
