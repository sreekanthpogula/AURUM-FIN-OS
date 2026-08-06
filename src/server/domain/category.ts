export interface Category {
  id: string;
  userId: string;
  name: string;
  parentId: string | null;
  icon: string | null;
}

export interface CategoryRepository {
  findByUser(userId: string): Promise<Category[]>;
  createMany(
    userId: string,
    categories: { name: string; icon: string }[],
  ): Promise<Category[]>;
}

/** Seeded for every new user on registration — see docs/ARCHITECTURE.md. */
export const DEFAULT_EXPENSE_CATEGORIES: { name: string; icon: string }[] = [
  { name: "Housing", icon: "home" },
  { name: "Food", icon: "utensils" },
  { name: "Transportation", icon: "car" },
  { name: "Medical", icon: "heart-pulse" },
  { name: "Shopping", icon: "shopping-bag" },
  { name: "Travel", icon: "plane" },
  { name: "Entertainment", icon: "clapperboard" },
  { name: "Utilities", icon: "plug" },
  { name: "Subscriptions", icon: "refresh-cw" },
  { name: "Education", icon: "graduation-cap" },
  { name: "Investments", icon: "trending-up" },
  { name: "Family", icon: "users" },
  { name: "Other", icon: "circle-ellipsis" },
];
