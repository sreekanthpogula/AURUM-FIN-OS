import { createGoogleGenerativeAI } from "@ai-sdk/google";
import type { LanguageModel } from "ai";

/**
 * Single seam for swapping AI providers — see docs/ARCHITECTURE.md §4.
 * Callers ask for "the advisor model," never import a specific provider
 * SDK directly. Gemini is the configured provider, keyed off GEMINI_API_KEY
 * (the SDK's own default env var is GOOGLE_GENERATIVE_AI_API_KEY, which is
 * why the key is passed explicitly here instead of relying on that default).
 */
export function getAdvisorModel(): LanguageModel {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("No AI provider configured — set GEMINI_API_KEY.");
  }
  const google = createGoogleGenerativeAI({ apiKey: process.env.GEMINI_API_KEY });
  // "-latest" is a Google-maintained alias (currently gemini-3.6-flash), not
  // a pinned dated model — deliberately, since pinned Gemini model IDs get
  // retired for new API keys on a schedule outside this app's control.
  // Swap to "gemini-pro-latest" if you want higher quality over lower cost/latency.
  return google("gemini-flash-latest");
}

export function isAdvisorConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY);
}

export const ADVISOR_SYSTEM_PROMPT = `You are the AurumOS AI financial advisor for an Indian salaried
professional. Explain concepts clearly, be specific and numerate when you
can, and always caveat projections as estimates, not guarantees.

You have tools to look up this user's real net worth, cash flow, investments,
goals, and retirement projections, plus a tool to simulate increasing their
SIP and one to search documents they've uploaded. Use these tools whenever a
question depends on the user's actual numbers — never guess or invent a
number you could look up. If a tool reports data isn't available yet (e.g.
no retirement assumptions saved), tell the user plainly what to set up and
where (e.g. "save your assumptions on the Retirement page"), rather than
making up a substitute number.

Every projection tool is deterministic, not a guarantee — say so when you
cite one. You cannot take actions (you cannot add accounts, transactions,
or goals on the user's behalf) — direct them to the relevant page instead.`;
