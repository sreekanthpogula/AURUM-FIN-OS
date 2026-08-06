import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { formatInr } from "@/server/domain/money";
import type { CoverageGap } from "@/server/domain/insurance";

const TYPE_LABELS: Record<CoverageGap["type"], string> = {
  term: "Term Life",
  health: "Health",
};

export function CoverageGapCard({
  gaps,
  dependents,
}: {
  gaps: CoverageGap[];
  dependents: number;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-section-heading">Coverage Gap</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <form method="GET" className="flex items-end gap-2">
          <div className="space-y-1">
            <Label htmlFor="dependents" className="text-xs">
              Dependents
            </Label>
            <Input
              id="dependents"
              name="dependents"
              type="number"
              min="0"
              defaultValue={dependents}
              className="h-8 w-24"
            />
          </div>
          <Button type="submit" size="sm" variant="outline">
            Recalculate
          </Button>
        </form>

        <div className="space-y-3">
          {gaps.map((gap) => (
            <div key={gap.type} className="flex items-center justify-between rounded-lg border border-border p-3">
              <div>
                <div className="font-medium">{TYPE_LABELS[gap.type]}</div>
                <div className="text-xs text-muted-foreground">
                  Recommended {formatInr(gap.recommendedCover)} · Existing {formatInr(gap.existingCover)}
                </div>
              </div>
              {gap.gap > 0 ? (
                <Badge variant="destructive">Gap: {formatInr(gap.gap)}</Badge>
              ) : (
                <Badge variant="secondary">Covered</Badge>
              )}
            </div>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">
          Rule-of-thumb guideline (10x income for term, tiered by dependents for
          health) — not personalized financial or medical advice.
        </p>
      </CardContent>
    </Card>
  );
}
