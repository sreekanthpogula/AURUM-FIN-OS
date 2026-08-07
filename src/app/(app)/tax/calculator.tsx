"use client";

import { useId, useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { formatInr, rupeesToMinorUnits } from "@/server/domain/money";
import {
  compareTaxRegimes,
  calculate80CRoomRemaining,
  calculate80DRoomRemaining,
  calculateCapitalGainsTax,
  calculateAdvanceTaxSchedule,
} from "@/server/domain/tax";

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

export function TaxCalculator() {
  const [grossIncome, setGrossIncome] = useState(3100000);
  const [section80C, setSection80C] = useState(150000);
  const [section80D, setSection80D] = useState(25000);
  const [section80CCD1B, setSection80CCD1B] = useState(50000);
  const [otherDeductions, setOtherDeductions] = useState(200000);
  const [hasParentsCover, setHasParentsCover] = useState(false);
  const [parentsSenior, setParentsSenior] = useState(false);
  const [ltcg, setLtcg] = useState(0);
  const [stcg, setStcg] = useState(0);

  const currentYear = new Date().getFullYear();

  const comparison = useMemo(
    () =>
      compareTaxRegimes(rupeesToMinorUnits(grossIncome), {
        section80C: rupeesToMinorUnits(section80C),
        section80D: rupeesToMinorUnits(section80D),
        section80CCD1B: rupeesToMinorUnits(section80CCD1B),
        otherDeductions: rupeesToMinorUnits(otherDeductions),
      }),
    [grossIncome, section80C, section80D, section80CCD1B, otherDeductions],
  );

  const room80C = calculate80CRoomRemaining(rupeesToMinorUnits(section80C));
  const room80D = calculate80DRoomRemaining(rupeesToMinorUnits(section80D), hasParentsCover, parentsSenior);
  const capitalGains = calculateCapitalGainsTax({
    equityLongTermGains: rupeesToMinorUnits(ltcg),
    equityShortTermGains: rupeesToMinorUnits(stcg),
  });
  const recommendedTax =
    comparison.recommended === "new" ? comparison.newRegime.totalTax : comparison.oldRegime.totalTax;
  const advanceTaxSchedule = calculateAdvanceTaxSchedule(recommendedTax, currentYear);

  return (
    <div className="space-y-4">
      <p className="rounded-lg border border-warning/30 bg-warning/10 px-4 py-3 text-sm text-warning-foreground">
        Uses FY2025-26 slabs as a planning estimate, not tax advice — Indian
        tax law changes almost every Union Budget, so verify against the
        current year&apos;s rules or a CA before filing.
      </p>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-section-heading">Your Numbers</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <NumberField label="Annual gross income (₹)" value={grossIncome} onChange={setGrossIncome} step="10000" />
            <div />
            <NumberField label="Section 80C (₹, old regime)" value={section80C} onChange={setSection80C} />
            <NumberField label="Section 80D (₹, old regime)" value={section80D} onChange={setSection80D} />
            <NumberField label="80CCD(1B) NPS (₹, old regime)" value={section80CCD1B} onChange={setSection80CCD1B} />
            <NumberField label="Other deductions (₹, old regime)" value={otherDeductions} onChange={setOtherDeductions} />
            <div className="flex items-center gap-2 pt-1">
              <Checkbox
                id="parents-cover"
                checked={hasParentsCover}
                onCheckedChange={(v) => setHasParentsCover(v === true)}
              />
              <Label htmlFor="parents-cover" className="text-sm font-normal">
                Health cover includes parents
              </Label>
            </div>
            <div className="flex items-center gap-2 pt-1">
              <Checkbox
                id="parents-senior"
                checked={parentsSenior}
                onCheckedChange={(v) => setParentsSenior(v === true)}
                disabled={!hasParentsCover}
              />
              <Label htmlFor="parents-senior" className="text-sm font-normal">
                Parents are senior citizens
              </Label>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-section-heading">Old vs New Regime</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Old regime tax</span>
                <span className="text-numeric font-medium">{formatInr(comparison.oldRegime.totalTax)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">New regime tax</span>
                <span className="text-numeric font-medium">{formatInr(comparison.newRegime.totalTax)}</span>
              </div>
              <div className="flex items-center justify-between border-t border-border pt-3">
                <span className="text-sm font-medium">Recommended</span>
                <Badge>
                  {comparison.recommended === "new" ? "New Regime" : "Old Regime"} — saves{" "}
                  {formatInr(comparison.savings)}
                </Badge>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-section-heading">Deduction Room Remaining</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Section 80C</span>
                <span className="text-numeric font-medium">{formatInr(room80C)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Section 80D</span>
                <span className="text-numeric font-medium">{formatInr(room80D)}</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-section-heading">Capital Gains (Equity)</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <NumberField label="Long-term gains this year (₹)" value={ltcg} onChange={setLtcg} />
          <NumberField label="Short-term gains this year (₹)" value={stcg} onChange={setStcg} />
          <div className="flex items-center justify-between sm:col-span-2 border-t border-border pt-3">
            <span className="text-sm font-medium">Total capital gains tax</span>
            <span className="text-numeric font-semibold">{formatInr(capitalGains.totalCapitalGainsTax)}</span>
          </div>
          <p className="text-xs text-muted-foreground sm:col-span-2">
            LTCG: 12.5% above a ₹1,25,000/year exemption. STCG: 20%. Equity only —
            debt fund and other gains are taxed at your slab rate instead.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-section-heading">Advance Tax Schedule</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto rounded-lg border border-border">
            <table className="w-full text-sm">
              <thead className="bg-muted/40 text-left text-xs text-muted-foreground">
                <tr>
                  <th className="px-4 py-2 font-medium">Installment</th>
                  <th className="px-4 py-2 font-medium">Due Date</th>
                  <th className="px-4 py-2 text-right font-medium">This Installment</th>
                  <th className="px-4 py-2 text-right font-medium">Cumulative</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {advanceTaxSchedule.map((installment) => (
                  <tr key={installment.label}>
                    <td className="px-4 py-3">{installment.label}</td>
                    <td className="px-4 py-3">{installment.dueDate}</td>
                    <td className="text-numeric px-4 py-3 text-right">
                      {formatInr(installment.installmentAmount)}
                    </td>
                    <td className="text-numeric px-4 py-3 text-right">
                      {formatInr(installment.cumulativeAmount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            Applies if your estimated annual tax exceeds ₹10,000, based on your recommended-regime liability above.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
