import type { Category, CategoryRepository } from "@/server/domain/category";
import { DEFAULT_EXPENSE_CATEGORIES } from "@/server/domain/category";

export class CategoriesService {
  constructor(private readonly repo: CategoryRepository) {}

  listCategories(userId: string): Promise<Category[]> {
    return this.repo.findByUser(userId);
  }

  seedDefaults(userId: string): Promise<Category[]> {
    return this.repo.createMany(userId, DEFAULT_EXPENSE_CATEGORIES);
  }
}
