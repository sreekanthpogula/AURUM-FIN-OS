import { HomeBuyingCalculator } from "./calculator";

export default function HomeBuyingPage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-page-title">Home Buying Planner</h1>
        <p className="text-muted-foreground">
          EMI, stamp duty, affordability, and a rent-vs-buy comparison —
          adjust the numbers to match your situation.
        </p>
      </div>
      <HomeBuyingCalculator />
    </div>
  );
}
