import { ChildEducationCalculator } from "./calculator";

export default function ChildPlanningPage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-page-title">Child Planning</h1>
        <p className="text-muted-foreground">
          Inflation-adjusted education fund projection — save it as a goal to track progress over time.
        </p>
      </div>
      <ChildEducationCalculator />
    </div>
  );
}
