"use client";

import { useRef, useState } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { formatInr, minorUnitsToRupees } from "@/server/domain/money";
import type { GoalWithProjection } from "@/server/application/goals";
import { deleteGoalAction, updateGoalProgressAction } from "./actions";

function ProgressBar({ percent }: { percent: number }) {
  const clamped = Math.min(100, Math.max(0, percent));
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
      <div
        className="h-full rounded-full bg-primary transition-all"
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}

function GoalCard({ goal }: { goal: GoalWithProjection }) {
  const [pending, setPending] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const progressPercent = (goal.currentAmount / goal.targetAmount) * 100;

  async function handleUpdateProgress(formData: FormData) {
    setPending(true);
    await updateGoalProgressAction(formData);
    setPending(false);
  }

  async function handleDelete() {
    setPending(true);
    await deleteGoalAction(goal.id);
    setPending(false);
  }

  return (
    <Card>
      <CardContent className="space-y-3 py-4">
        <div className="flex items-start justify-between">
          <div>
            <div className="font-medium">{goal.name}</div>
            <div className="text-xs text-muted-foreground">
              Target {new Date(goal.targetDate).toLocaleDateString("en-IN", {
                month: "short",
                year: "numeric",
              })}{" "}
              · {goal.projection.monthsRemaining} months left
            </div>
          </div>
          <Button size="icon" variant="ghost" onClick={handleDelete} disabled={pending} aria-label={`Delete ${goal.name}`}>
            <Trash2 className="size-4" />
          </Button>
        </div>

        <ProgressBar percent={progressPercent} />
        <div className="flex items-center justify-between text-sm">
          <span className="text-numeric font-medium">{formatInr(goal.currentAmount)}</span>
          <span className="text-numeric text-muted-foreground">of {formatInr(goal.targetAmount)}</span>
        </div>

        <div className="flex items-center gap-2">
          <Badge variant={goal.projection.onTrack ? "secondary" : "destructive"}>
            {goal.projection.onTrack ? "On track" : "Behind"}
          </Badge>
          <span className="text-xs text-muted-foreground">
            {goal.projection.onTrack
              ? `Projected surplus ${formatInr(goal.projection.shortfallOrSurplus)}`
              : `Needs ${formatInr(goal.projection.requiredMonthlyContribution)}/mo to catch up`}
          </span>
        </div>

        <form ref={formRef} action={handleUpdateProgress} className="flex items-center gap-2 pt-1">
          <input type="hidden" name="goalId" value={goal.id} />
          <Input
            key={goal.currentAmount}
            name="currentAmountRupees"
            type="number"
            step="0.01"
            placeholder="Update saved amount"
            defaultValue={minorUnitsToRupees(goal.currentAmount)}
            className="h-8"
          />
          <Button type="submit" size="sm" variant="outline" disabled={pending}>
            Update
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

export function GoalList({ goals }: { goals: GoalWithProjection[] }) {
  if (goals.length === 0) {
    return <p className="text-sm text-muted-foreground">No goals yet.</p>;
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {goals.map((goal) => (
        <GoalCard key={goal.id} goal={goal} />
      ))}
    </div>
  );
}
