"use client";

import { useState, type FormEvent } from "react";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { Sparkles, X, ArrowUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";

/**
 * Conversational advisor (Phase 0). It can explain concepts and reason
 * generally, but has no tool access to real account data yet — that lands
 * in Phase 5 once the domain calculators it would narrate over exist (see
 * docs/ROADMAP.md). The system prompt tells the model to say so rather
 * than invent numbers.
 */
export function AiPanel() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const { messages, sendMessage, status, error } = useChat({
    transport: new DefaultChatTransport({ api: "/api/chat" }),
  });

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!input.trim()) return;
    sendMessage({ text: input });
    setInput("");
  }

  return (
    <>
      <Button
        size="icon"
        onClick={() => setOpen((value) => !value)}
        className="fixed bottom-6 right-6 z-40 size-12 rounded-full shadow-lg"
        aria-label="Toggle AI advisor"
      >
        <Sparkles className="size-5" />
      </Button>

      <aside
        className={cn(
          "fixed inset-y-0 right-0 z-30 flex w-full max-w-sm flex-col border-l border-border bg-card transition-transform duration-300 ease-out md:w-96",
          open ? "translate-x-0" : "translate-x-full",
        )}
        aria-hidden={!open}
      >
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <div className="flex items-center gap-2 font-medium">
            <Sparkles className="size-4 text-primary" />
            AI Advisor
          </div>
          <Button
            size="icon"
            variant="ghost"
            onClick={() => setOpen(false)}
            aria-label="Close AI advisor"
          >
            <X className="size-4" />
          </Button>
        </div>

        <ScrollArea className="flex-1 px-4 py-4">
          {messages.length === 0 && (
            <p className="text-sm text-muted-foreground">
              Ask about FIRE, tax regimes, SIPs, or anything else — I&apos;ll
              flag when an answer would be more useful with your real
              numbers added.
            </p>
          )}
          <div className="space-y-4">
            {messages.map((message) => (
              <div
                key={message.id}
                className={cn(
                  "max-w-[85%] rounded-2xl px-3 py-2 text-sm",
                  message.role === "user"
                    ? "ml-auto bg-primary text-primary-foreground"
                    : "bg-secondary text-secondary-foreground",
                )}
              >
                {message.parts
                  .filter((part) => part.type === "text")
                  .map((part, index) => (
                    <span key={index}>{part.text}</span>
                  ))}
              </div>
            ))}
            {error && (
              <div className="max-w-[85%] rounded-2xl bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {error.message || "Something went wrong reaching the AI advisor. Please try again."}
              </div>
            )}
          </div>
        </ScrollArea>

        <form
          onSubmit={handleSubmit}
          className="flex items-center gap-2 border-t border-border p-3"
        >
          <Input
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="Ask your AI advisor…"
            disabled={status === "streaming" || status === "submitted"}
          />
          <Button
            type="submit"
            size="icon"
            disabled={status === "streaming" || status === "submitted"}
          >
            <ArrowUp className="size-4" />
          </Button>
        </form>
      </aside>
    </>
  );
}
