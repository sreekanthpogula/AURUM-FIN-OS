import { Receipt } from "lucide-react";
import { ComingSoon } from "@/components/coming-soon";

export default function TaxPage() {
  return (
    <ComingSoon
      icon={Receipt}
      title="Tax Planning"
      description="Old vs. new regime comparison, 80C/80D optimization, capital gains tracking, and advance tax reminders."
      phase="Phase 6"
    />
  );
}
