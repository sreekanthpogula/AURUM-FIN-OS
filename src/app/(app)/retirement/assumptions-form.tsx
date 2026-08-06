"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { minorUnitsToRupees } from "@/server/domain/money";
import type { UserAssumptions } from "@/server/domain/retirement";
import { saveAssumptionsAction } from "./actions";

export function AssumptionsForm({ assumptions }: { assumptions: UserAssumptions | null }) {
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(formData: FormData) {
    setSubmitting(true);
    await saveAssumptionsAction(formData);
    setSubmitting(false);
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-section-heading">Your Assumptions</CardTitle>
      </CardHeader>
      <CardContent>
        <form
          key={JSON.stringify(assumptions)}
          action={handleSubmit}
          className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
        >
          <div className="space-y-2">
            <Label htmlFor="currentAge">Current age</Label>
            <Input
              id="currentAge"
              name="currentAge"
              type="number"
              defaultValue={assumptions?.currentAge ?? 30}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="retirementAge">Retirement age</Label>
            <Input
              id="retirementAge"
              name="retirementAge"
              type="number"
              defaultValue={assumptions?.retirementAge ?? 55}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="expectedAnnualReturnPercent">Expected annual return (%)</Label>
            <Input
              id="expectedAnnualReturnPercent"
              name="expectedAnnualReturnPercent"
              type="number"
              step="0.1"
              defaultValue={
                assumptions ? assumptions.expectedAnnualReturnBps / 100 : 8
              }
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="inflationPercent">Inflation (%)</Label>
            <Input
              id="inflationPercent"
              name="inflationPercent"
              type="number"
              step="0.1"
              defaultValue={assumptions ? assumptions.inflationBps / 100 : 6}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="withdrawalRatePercent">Withdrawal rate (%)</Label>
            <Input
              id="withdrawalRatePercent"
              name="withdrawalRatePercent"
              type="number"
              step="0.1"
              defaultValue={assumptions ? assumptions.withdrawalRateBps / 100 : 4}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="annualExpensesOverrideRupees">
              Annual expenses override (₹, optional)
            </Label>
            <Input
              id="annualExpensesOverrideRupees"
              name="annualExpensesOverrideRupees"
              type="number"
              step="0.01"
              defaultValue={
                assumptions?.annualExpensesOverride
                  ? minorUnitsToRupees(assumptions.annualExpensesOverride)
                  : undefined
              }
              placeholder="Uses your actual expenses if blank"
            />
          </div>
          <div className="sm:col-span-2 lg:col-span-3">
            <Button type="submit" disabled={submitting}>
              {submitting ? "Saving…" : "Save assumptions"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
