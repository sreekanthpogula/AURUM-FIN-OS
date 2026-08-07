"use client";

import { useState, type ComponentProps } from "react";
import Markdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { isToolUIPart, getToolName, type UIMessage } from "ai";
import { Check, Copy, Loader2, Sparkles, User } from "lucide-react";
import { cn } from "@/lib/utils";

const TOOL_LABELS: Record<string, string> = {
  getNetWorthSummary: "Checking your net worth",
  getCashFlowSummary: "Checking your cash flow",
  getInvestmentSummary: "Checking your investments",
  getGoalsSummary: "Checking your goals",
  getRetirementSummary: "Checking your retirement projection",
  simulateSipIncrease: "Simulating a SIP increase",
  searchDocuments: "Searching your documents",
};

function ToolChip({ toolName, done }: { toolName: string; done: boolean }) {
  return (
    <div className="flex items-center gap-1.5 rounded-full bg-black/5 px-2.5 py-1 text-xs text-muted-foreground dark:bg-white/5">
      {done ? (
        <Check className="size-3 text-success" />
      ) : (
        <Loader2 className="size-3 animate-spin" />
      )}
      {TOOL_LABELS[toolName] ?? `Using ${toolName}`}
    </div>
  );
}

const markdownComponents: Components = {
  p: (props) => <p className="mb-2 leading-relaxed last:mb-0" {...props} />,
  strong: (props) => <strong className="font-semibold" {...props} />,
  ul: (props) => <ul className="mb-2 ml-4 list-disc space-y-1 last:mb-0" {...props} />,
  ol: (props) => <ol className="mb-2 ml-4 list-decimal space-y-1 last:mb-0" {...props} />,
  li: (props) => <li {...props} />,
  a: (props) => (
    <a className="underline underline-offset-2 hover:opacity-80" target="_blank" rel="noreferrer" {...props} />
  ),
  code: ({ className, children, ...props }: ComponentProps<"code">) => {
    const isBlock = className?.includes("language-");
    return isBlock ? (
      <code
        className="my-1.5 block overflow-x-auto rounded-md bg-black/10 p-2 font-mono text-xs dark:bg-white/10"
        {...props}
      >
        {children}
      </code>
    ) : (
      <code className="rounded bg-black/10 px-1 py-0.5 font-mono text-xs dark:bg-white/10" {...props}>
        {children}
      </code>
    );
  },
  table: (props) => (
    <div className="mb-2 overflow-x-auto last:mb-0">
      <table className="w-full border-collapse text-xs" {...props} />
    </div>
  ),
  th: (props) => <th className="border-b border-current/20 px-2 py-1 text-left font-medium" {...props} />,
  td: (props) => <td className="border-b border-current/10 px-2 py-1" {...props} />,
  blockquote: (props) => (
    <blockquote className="mb-2 border-l-2 border-current/30 pl-2 italic last:mb-0" {...props} />
  ),
};

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  if (!text) return null;
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        } catch {
          // clipboard permission denied — silently no-op
        }
      }}
      className="rounded p-1 text-muted-foreground opacity-0 transition-opacity hover:bg-black/5 hover:text-foreground group-hover:opacity-100 dark:hover:bg-white/10"
      aria-label="Copy message"
    >
      {copied ? <Check className="size-3" /> : <Copy className="size-3" />}
    </button>
  );
}

export function ChatMessage({
  message,
  streaming,
}: {
  message: UIMessage;
  streaming: boolean;
}) {
  const isUser = message.role === "user";
  const fullText = message.parts
    .filter((part) => part.type === "text")
    .map((part) => part.text)
    .join("\n\n");

  return (
    <div className={cn("flex items-start gap-2", isUser && "flex-row-reverse")}>
      <div
        className={cn(
          "flex size-6 shrink-0 items-center justify-center rounded-full",
          isUser ? "bg-primary/15 text-primary" : "bg-accent/15 text-accent",
        )}
      >
        {isUser ? <User className="size-3.5" /> : <Sparkles className="size-3.5" />}
      </div>

      <div className={cn("group flex min-w-0 max-w-[82%] flex-col gap-1", isUser && "items-end")}>
        <div
          className={cn(
            "min-w-0 rounded-2xl px-3 py-2 text-sm",
            isUser
              ? "rounded-tr-sm bg-primary text-primary-foreground"
              : "rounded-tl-sm bg-secondary text-secondary-foreground",
          )}
        >
          {message.parts.map((part, index) => {
            if (part.type === "text") {
              return isUser ? (
                <span key={index} className="whitespace-pre-wrap break-words">
                  {part.text}
                </span>
              ) : (
                <div key={index} className="min-w-0 [&_*]:break-words">
                  <Markdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
                    {part.text}
                  </Markdown>
                </div>
              );
            }
            if (isToolUIPart(part)) {
              return (
                <div key={index} className="my-1 first:mt-0 last:mb-0">
                  <ToolChip
                    toolName={getToolName(part)}
                    done={part.state === "output-available" || part.state === "output-error"}
                  />
                </div>
              );
            }
            return null;
          })}
          {streaming && (
            <span className="ml-0.5 inline-block h-3.5 w-1 animate-pulse rounded-full bg-current align-middle" />
          )}
        </div>
        {!isUser && !streaming && fullText && <CopyButton text={fullText} />}
      </div>
    </div>
  );
}

export function TypingIndicator() {
  return (
    <div className="flex items-start gap-2">
      <div className="flex size-6 shrink-0 items-center justify-center rounded-full bg-accent/15 text-accent">
        <Sparkles className="size-3.5" />
      </div>
      <div className="flex items-center gap-1 rounded-2xl rounded-tl-sm bg-secondary px-3 py-2.5">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="size-1.5 animate-bounce rounded-full bg-muted-foreground"
            style={{ animationDelay: `${i * 0.15}s` }}
          />
        ))}
      </div>
    </div>
  );
}
