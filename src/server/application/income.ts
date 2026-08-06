import type {
  IncomeSource,
  IncomeSourceRepository,
  NewIncomeSourceInput,
} from "@/server/domain/income";
import { forecastAnnualIncome, forecastMonthlyIncome } from "@/server/domain/income";

export class IncomeService {
  constructor(private readonly repo: IncomeSourceRepository) {}

  listSources(userId: string): Promise<IncomeSource[]> {
    return this.repo.findByUser(userId);
  }

  addSource(input: NewIncomeSourceInput): Promise<IncomeSource> {
    return this.repo.create(input);
  }

  deactivateSource(id: string, userId: string): Promise<void> {
    return this.repo.setActive(id, userId, false);
  }

  async getForecast(userId: string): Promise<{ annual: number; monthly: number }> {
    const sources = await this.repo.findByUser(userId);
    return {
      annual: forecastAnnualIncome(sources),
      monthly: forecastMonthlyIncome(sources),
    };
  }
}
