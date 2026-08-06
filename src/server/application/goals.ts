import type { Goal, GoalRepository, NewGoalInput, GoalProjection } from "@/server/domain/goal";
import { projectGoal } from "@/server/domain/goal";
import type { MinorUnits } from "@/server/domain/money";

export interface GoalWithProjection extends Goal {
  projection: GoalProjection;
}

export class GoalsService {
  constructor(private readonly repo: GoalRepository) {}

  async listGoalsWithProjection(userId: string): Promise<GoalWithProjection[]> {
    const goals = await this.repo.findByUser(userId);
    return goals.map((goal) => ({ ...goal, projection: projectGoal(goal) }));
  }

  addGoal(input: NewGoalInput): Promise<Goal> {
    return this.repo.create(input);
  }

  updateProgress(id: string, userId: string, currentAmount: MinorUnits): Promise<Goal> {
    return this.repo.updateProgress(id, userId, currentAmount);
  }

  deleteGoal(id: string, userId: string): Promise<void> {
    return this.repo.delete(id, userId);
  }
}
