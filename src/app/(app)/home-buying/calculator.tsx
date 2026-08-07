"use client";

import { useId, useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { formatInr, rupeesToMinorUnits } from "@/server/domain/money";
import {
  assessAffordability,
  calculateEmi,
  compareRentVsBuy,
  estimateStampDutyAndRegistration,
} from "@/server/domain/home-buying";

const RATING_LABELS = {
  comfortable: "Comfortable",
  manageable: "Manageable",
  stretched: "Stretched",
  unaffordable: "Unaffordable",
} as const;

const RATING_VARIANT = {
  comfortable: "secondary",
  manageable: "secondary",
  stretched: "destructive",
  unaffordable: "destructive",
} as const;

function NumberField({
  label,
  value,
  onChange,
  step = "1",
  suffix,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  step?: string;
  suffix?: string;
}) {
  const id = useId();
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <div className="relative">
        <Input
          id={id}
          type="number"
          step={step}
          value={value}
          onChange={(e) => onChange(Number(e.target.value) || 0)}
        />
        {suffix && (
          <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-muted-foreground">
            {suffix}
          </span>
        )}
      </div>
    </div>
  );
}

export function HomeBuyingCalculator() {
  const [propertyPrice, setPropertyPrice] = useState(7500000);
  const [downPaymentPercent, setDownPaymentPercent] = useState(20);
  const [loanRate, setLoanRate] = useState(8.5);
  const [loanTenure, setLoanTenure] = useState(20);
  const [monthlyIncome, setMonthlyIncome] = useState(258000);
  const [existingEmis, setExistingEmis] = useState(0);
  const [monthlyRent, setMonthlyRent] = useState(35000);
  const [monthlyMaintenance, setMonthlyMaintenance] = useState(4000);
  const [appreciation, setAppreciation] = useState(6);
  const [investmentReturn, setInvestmentReturn] = useState(10);
  const [rentIncrease, setRentIncrease] = useState(5);
  const [horizonYears, setHorizonYears] = useState(20);

  const results = useMemo(() => {
    const priceMinor = rupeesToMinorUnits(propertyPrice);
    const loanPrincipal = rupeesToMinorUnits(propertyPrice * (1 - downPaymentPercent / 100));
    const emi = calculateEmi(loanPrincipal, loanRate / 100 / 12, loanTenure * 12);
    const stampDuty = estimateStampDutyAndRegistration(priceMinor);
    const affordability = assessAffordability(
      rupeesToMinorUnits(monthlyIncome),
      emi,
      rupeesToMinorUnits(existingEmis),
    );
    const rentVsBuy = compareRentVsBuy({
      propertyPrice: priceMinor,
      downPaymentPercent: downPaymentPercent / 100,
      loanAnnualRate: loanRate / 100,
      loanTenureYears: loanTenure,
      monthlyRent: rupeesToMinorUnits(monthlyRent),
      monthlyMaintenance: rupeesToMinorUnits(monthlyMaintenance),
      propertyAppreciationAnnual: appreciation / 100,
      investmentReturnAnnual: investmentReturn / 100,
      rentIncreaseAnnual: rentIncrease / 100,
      horizonYears,
    });

    return { emi, stampDuty, affordability, rentVsBuy };
  }, [
    propertyPrice,
    downPaymentPercent,
    loanRate,
    loanTenure,
    monthlyIncome,
    existingEmis,
    monthlyRent,
    monthlyMaintenance,
    appreciation,
    investmentReturn,
    rentIncrease,
    horizonYears,
  ]);

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="text-section-heading">Your Numbers</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <NumberField label="Property price (₹)" value={propertyPrice} onChange={setPropertyPrice} step="10000" />
          <NumberField label="Down payment (%)" value={downPaymentPercent} onChange={setDownPaymentPercent} />
          <NumberField label="Loan interest rate (%)" value={loanRate} onChange={setLoanRate} step="0.1" />
          <NumberField label="Loan tenure (years)" value={loanTenure} onChange={setLoanTenure} />
          <NumberField label="Your monthly income (₹)" value={monthlyIncome} onChange={setMonthlyIncome} step="1000" />
          <NumberField label="Existing EMIs (₹)" value={existingEmis} onChange={setExistingEmis} step="1000" />
          <NumberField label="Comparable monthly rent (₹)" value={monthlyRent} onChange={setMonthlyRent} step="1000" />
          <NumberField label="Monthly maintenance (₹)" value={monthlyMaintenance} onChange={setMonthlyMaintenance} step="500" />
          <NumberField label="Property appreciation (%/yr)" value={appreciation} onChange={setAppreciation} step="0.5" />
          <NumberField label="Investment return if renting (%/yr)" value={investmentReturn} onChange={setInvestmentReturn} step="0.5" />
          <NumberField label="Rent increase (%/yr)" value={rentIncrease} onChange={setRentIncrease} step="0.5" />
          <NumberField label="Comparison horizon (years)" value={horizonYears} onChange={setHorizonYears} />
        </CardContent>
      </Card>

      <div className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-section-heading">EMI &amp; Affordability</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Monthly EMI</span>
              <span className="text-numeric text-lg font-semibold">{formatInr(results.emi)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Stamp duty + registration</span>
              <span className="text-numeric font-medium">{formatInr(results.stampDuty.total)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">EMI-to-income ratio</span>
              <div className="flex items-center gap-2">
                <span className="text-numeric font-medium">
                  {(results.affordability.emiToIncomeRatio * 100).toFixed(0)}%
                </span>
                <Badge variant={RATING_VARIANT[results.affordability.rating]}>
                  {RATING_LABELS[results.affordability.rating]}
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-section-heading">
              Rent vs Buy ({horizonYears}-year horizon)
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Net worth if you buy</span>
              <span className="text-numeric font-medium">{formatInr(results.rentVsBuy.buyNetWorth)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Net worth if you rent &amp; invest</span>
              <span className="text-numeric font-medium">{formatInr(results.rentVsBuy.rentNetWorth)}</span>
            </div>
            <div className="flex items-center justify-between border-t border-border pt-3">
              <span className="text-sm font-medium">Recommendation</span>
              <Badge variant={results.rentVsBuy.recommendation === "buy" ? "default" : "secondary"}>
                {results.rentVsBuy.recommendation === "buy" ? "Buy" : "Rent"} — better by{" "}
                {formatInr(results.rentVsBuy.difference)}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              A projection based on your assumptions above, not a guarantee — small changes in
              appreciation or investment return can flip the recommendation.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
