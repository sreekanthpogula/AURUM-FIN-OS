import { convertToModelMessages, stepCountIs, streamText, type UIMessage } from "ai";
import { auth } from "@/auth";
import {
  getAdvisorModel,
  isAdvisorConfigured,
  ADVISOR_SYSTEM_PROMPT,
} from "@/server/infrastructure/ai/provider";
import { buildAdvisorTools } from "@/server/infrastructure/ai/tools";

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user) {
    return new Response("Unauthorized", { status: 401 });
  }

  if (!isAdvisorConfigured()) {
    return new Response(
      "The AI advisor isn't configured yet — set GEMINI_API_KEY.",
      { status: 503 },
    );
  }

  const { messages }: { messages: UIMessage[] } = await request.json();

  const result = streamText({
    model: getAdvisorModel(),
    system: ADVISOR_SYSTEM_PROMPT,
    messages: await convertToModelMessages(messages),
    tools: buildAdvisorTools(session.user.id),
    stopWhen: stepCountIs(5),
  });

  return result.toUIMessageStreamResponse();
}
