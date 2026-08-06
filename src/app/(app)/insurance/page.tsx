import { ShieldCheck } from "lucide-react";
import { ComingSoon } from "@/components/coming-soon";

export default function InsurancePage() {
  return (
    <ComingSoon
      icon={ShieldCheck}
      title="Insurance"
      description="Health, term, personal accident, vehicle, and home insurance tracking with coverage-gap recommendations."
      phase="Phase 4"
    />
  );
}
