import { auth } from "@/auth";
import { InsuranceService } from "@/server/application/insurance";
import { DrizzleInsurancePolicyRepository } from "@/server/infrastructure/db/insurance-repository";
import { DrizzleIncomeSourceRepository } from "@/server/infrastructure/db/income-source-repository";
import { maskPolicyNumber } from "@/server/domain/insurance";
import { AddPolicyDialog } from "./add-policy-dialog";
import { PolicyList, type DisplayPolicy } from "./policy-list";
import { CoverageGapCard } from "./coverage-gap-card";

export default async function InsurancePage({
  searchParams,
}: {
  searchParams: Promise<{ dependents?: string }>;
}) {
  const session = await auth();
  const userId = session!.user.id;
  const { dependents: dependentsParam } = await searchParams;
  const dependents = Math.max(0, Number(dependentsParam) || 0);

  const service = new InsuranceService(
    new DrizzleInsurancePolicyRepository(),
    new DrizzleIncomeSourceRepository(),
  );

  const [policies, gaps] = await Promise.all([
    service.listPolicies(userId),
    service.getCoverageGaps(userId, dependents),
  ]);

  const displayPolicies: DisplayPolicy[] = policies.map((p) => ({
    id: p.id,
    type: p.type,
    provider: p.provider,
    coverAmount: p.coverAmount,
    premiumAmount: p.premiumAmount,
    premiumFrequency: p.premiumFrequency,
    maskedPolicyNumber: p.policyNumber ? maskPolicyNumber(p.policyNumber) : null,
    expiryDate: p.expiryDate,
  }));

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-page-title">Insurance</h1>
          <p className="text-muted-foreground">
            Health, term, accident, vehicle, and home cover — plus where you&apos;re underinsured.
          </p>
        </div>
        <AddPolicyDialog />
      </div>

      <CoverageGapCard gaps={gaps} dependents={dependents} />

      <div className="space-y-4">
        <h2 className="text-section-heading">Your Policies</h2>
        <PolicyList policies={displayPolicies} />
      </div>
    </div>
  );
}
