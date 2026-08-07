"use client";

import { useId, useMemo, useState } from "react";
import { Save } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatInr, minorUnitsToRupees, rupeesToMinorUnits } from "@/server/domain/money";
import { projectEducationFund } from "@/server/domain/child-education";
import { addGoalAction } from "@/app/(app)/goals/actions";

function NumberField({
  label,
  value,
  onChange,
  step = "1000",
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  step?: string;
}) {
  const id = useId();
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} type="number" step={step} value={value} onChange={(e) => onChange(Number(e.target.value) || 0)} />
    </div>
  );
}

export function ChildEducationCalculator() {
  const childNameId = useId();
  const [childName, setChildName] = useState("");
  const [currentCost, setCurrentCost] = useState(2000000);
  const [yearsUntilNeeded, setYearsUntilNeeded] = useState(15);
  const [educationInflation, setEducationInflation] = useState(9);
  const [currentSavings, setCurrentSavings] = useState(0);
  const [monthlyContribution, setMonthlyContribution] = useState(10000);
  const [expectedReturn, setExpectedReturn] = useState(10);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const projection = useMemo(
    () =>
      projectEducationFund({
        currentCostToday: rupeesToMinorUnits(currentCost),
        yearsUntilNeeded,
        educationInflationAnnual: educationInflation / 100,
        currentSavings: rupeesToMinorUnits(currentSavings),
        monthlyContribution: rupeesToMinorUnits(monthlyContribution),
        expectedAnnualReturn: expectedReturn / 100,
      }),
    [currentCost, yearsUntilNeeded, educationInflation, currentSavings, monthlyContribution, expectedReturn],
  );

  async function handleSaveAsGoal() {
    setSaving(true);
    const targetDate = new Date();
    targetDate.setFullYear(targetDate.getFullYear() + yearsUntilNeeded);

    const formData = new FormData();
    formData.set("name", childName ? `${childName}'s Education Fund` : "Child Education Fund");
    formData.set("targetAmountRupees", String(minorUnitsToRupees(projection.inflatedFutureCost)));
    formData.set("currentAmountRupees", String(currentSavings));
    formData.set("targetDate", targetDate.toISOString().slice(0, 10));
    formData.set("monthlyContributionRupees", String(monthlyContribution));
    formData.set("expectedAnnualReturnPercent", String(expectedReturn));

    await addGoalAction(formData);
    setSaving(false);
    setSaved(true);
  }

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="text-section-heading">Your Numbers</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor={childNameId}>Child&apos;s name (optional)</Label>
            <Input id={childNameId} value={childName} onChange={(e) => setChildName(e.target.value)} placeholder="Aanya" />
          </div>
          <NumberField label="Cost of education today (₹)" value={currentCost} onChange={setCurrentCost} step="10000" />
          <NumberField label="Years until needed" value={yearsUntilNeeded} onChange={setYearsUntilNeeded} step="1" />
          <NumberField label="Education inflation (%/yr)" value={educationInflation} onChange={setEducationInflation} step="0.5" />
          <NumberField label="Saved so far (₹)" value={currentSavings} onChange={setCurrentSavings} />
          <NumberField label="Monthly contribution (₹)" value={monthlyContribution} onChange={setMonthlyContribution} />
          <NumberField label="Expected annual return (%)" value={expectedReturn} onChange={setExpectedReturn} step="0.5" />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-section-heading">Projection</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">Cost today</span>
            <span className="text-numeric font-medium">{formatInr(rupeesToMinorUnits(currentCost))}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">
              Inflation-adjusted cost in {yearsUntilNeeded} years
            </span>
            <span className="text-numeric text-lg font-semibold">
              {formatInr(projection.inflatedFutureCost)}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">Projected savings by then</span>
            <span className="text-numeric font-medium">{formatInr(projection.projectedSavings)}</span>
          </div>
          <div className="flex items-center justify-between border-t border-border pt-3">
            <span className="text-sm font-medium">Status</span>
            <Badge variant={projection.onTrack ? "secondary" : "destructive"}>
              {projection.onTrack ? "On track" : "Behind"}
            </Badge>
          </div>
          {!projection.onTrack && (
            <p className="text-xs text-muted-foreground">
              You&apos;d need about {formatInr(projection.requiredMonthlyContribution)}/month to
              reach the inflation-adjusted target instead of{" "}
              {formatInr(rupeesToMinorUnits(monthlyContribution))}/month.
            </p>
          )}

          <Button onClick={handleSaveAsGoal} disabled={saving || saved} className="w-full">
            <Save className="size-4" />
            {saved ? "Saved to Goals" : saving ? "Saving…" : "Save as a Goal"}
          </Button>
          {saved && (
            <p className="text-center text-xs text-muted-foreground">
              Track ongoing progress on the Goals page.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
