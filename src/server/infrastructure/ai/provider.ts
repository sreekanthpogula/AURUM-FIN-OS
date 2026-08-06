import { anthropic } from "@ai-sdk/anthropic";
import type { LanguageModel } from "ai";

/**
 * Single seam for swapping AI providers (Anthropic today, OpenAI/local
 * later) — see docs/ARCHITECTURE.md §4. Callers ask for "the advisor
 * model," never import a specific provider SDK directly.
 */
export function getAdvisorModel(): LanguageModel {
  return anthropic("claude-sonnet-4-5");
}

export const ADVISOR_SYSTEM_PROMPT = `You are the AurumOS AI financial advisor for an Indian salaried
professional. Explain concepts clearly, be specific and numerate when you
can, and always caveat projections as estimates, not guarantees. You do not
yet have access to this user's real account data — say so plainly rather
than inventing numbers, and suggest they add accounts on the Net Worth page
so future answers can be grounded in their real data.`;
