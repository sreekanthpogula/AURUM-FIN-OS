import type { Category } from "./category";

/**
 * Rule-based auto-categorization (docs/ROADMAP.md Phase 2: "rule-based
 * first, ML-assisted later"). Keyword → default category name. Matching is
 * case-insensitive substring search over the transaction description.
 */
const CATEGORY_KEYWORDS: Record<string, string[]> = {
  Housing: ["rent", "landlord", "maintenance"],
  Food: ["swiggy", "zomato", "restaurant", "grocery", "bigbasket", "zepto", "blinkit"],
  Transportation: ["uber", "ola", "rapido", "petrol", "fuel", "metro", "irctc"],
  Medical: ["pharmacy", "hospital", "clinic", "apollo", "practo", "medplus"],
  Shopping: ["amazon", "flipkart", "myntra", "ajio"],
  Travel: ["makemytrip", "goibibo", "airbnb", "indigo", "airline"],
  Entertainment: ["netflix", "bookmyshow", "pvr", "inox"],
  Utilities: ["electricity", "water bill", "broadband", "gas bill", "wifi"],
  Subscriptions: ["spotify", "prime", "hotstar", "youtube premium", "icloud"],
  Education: ["udemy", "coursera", "tuition", "school fee"],
  Investments: ["sip", "mutual fund", "zerodha", "groww", "upstox"],
  Family: ["school", "daycare"],
};

/** Suggests a category for a transaction description, or null if no rule matches. */
export function suggestCategory(
  description: string,
  categories: Category[],
): Category | null {
  const lower = description.toLowerCase();

  for (const [categoryName, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    if (keywords.some((keyword) => lower.includes(keyword))) {
      const match = categories.find((c) => c.name === categoryName);
      if (match) return match;
    }
  }

  return null;
}
