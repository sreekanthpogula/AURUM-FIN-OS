import { TaxCalculator } from "./calculator";

export default function TaxPage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-page-title">Tax Planning</h1>
        <p className="text-muted-foreground">
          Old vs. new regime, deduction room, capital gains, and your advance tax schedule.
        </p>
      </div>
      <TaxCalculator />
    </div>
  );
}
