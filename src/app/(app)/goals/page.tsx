import { auth } from "@/auth";
import { GoalsService } from "@/server/application/goals";
import { DrizzleGoalRepository } from "@/server/infrastructure/db/goal-repository";
import { AddGoalDialog } from "./add-goal-dialog";
import { GoalList } from "./goal-list";

export default async function GoalsPage() {
  const session = await auth();
  const userId = session!.user.id;

  const goalsService = new GoalsService(new DrizzleGoalRepository());
  const goals = await goalsService.listGoalsWithProjection(userId);

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-page-title">Goals</h1>
          <p className="text-muted-foreground">
            Timeline, projected value, and whether you&apos;re on track — deterministic, not a fake probability.
          </p>
        </div>
        <AddGoalDialog />
      </div>

      <GoalList goals={goals} />
    </div>
  );
}
