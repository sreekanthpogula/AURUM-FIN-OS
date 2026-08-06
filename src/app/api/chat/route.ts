import { convertToModelMessages, streamText, type UIMessage } from "ai";
import { auth } from "@/auth";
import { getAdvisorModel, ADVISOR_SYSTEM_PROMPT } from "@/server/infrastructure/ai/provider";

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user) {
    return new Response("Unauthorized", { status: 401 });
  }

  if (!process.env.ANTHROPIC_API_KEY) {
    return new Response(
      "The AI advisor isn't configured yet — set ANTHROPIC_API_KEY.",
      { status: 503 },
    );
  }

  const { messages }: { messages: UIMessage[] } = await request.json();

  const result = streamText({
    model: getAdvisorModel(),
    system: ADVISOR_SYSTEM_PROMPT,
    messages: await convertToModelMessages(messages),
  });

  return result.toUIMessageStreamResponse();
}
