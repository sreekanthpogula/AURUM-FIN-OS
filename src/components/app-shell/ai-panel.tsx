"use client";

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { Sparkles, X, ArrowUp, Minus, RotateCcw, GripHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useFloatingWindow } from "./use-floating-window";
import { ChatMessage, TypingIndicator } from "./ai-panel-message";

const SUGGESTIONS = [
  "What's my current net worth?",
  "How's my cash flow this month?",
  "Am I on track for retirement?",
  "What if I increase my SIP by ₹5,000?",
];

export function AiPanel() {
  const [open, setOpen] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [input, setInput] = useState("");
  const { messages, sendMessage, status, error, setMessages } = useChat({
    transport: new DefaultChatTransport({ api: "/api/chat" }),
  });
  const { geometry, interacting, startDrag, startResize } = useFloatingWindow();

  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const busy = status === "streaming" || status === "submitted";

  useEffect(() => {
    if (!open || minimized) return;
    const el = scrollAreaRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, status, open, minimized]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
  }, [input]);

  useEffect(() => {
    if (open && !minimized) textareaRef.current?.focus();
  }, [open, minimized]);

  function submit(text: string) {
    if (!text.trim() || busy) return;
    sendMessage({ text });
    setInput("");
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    submit(input);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      submit(input);
    }
  }

  const lastMessage = messages[messages.length - 1];
  const isStreamingLast = status === "streaming" && lastMessage?.role === "assistant";

  return (
    <>
      <Button
        size="icon"
        onClick={() => {
          setOpen((value) => !value);
          setMinimized(false);
        }}
        className={cn(
          "fixed bottom-6 right-6 z-40 size-12 rounded-full shadow-lg transition-all duration-200 hover:scale-105 active:scale-95",
          open ? "pointer-events-none scale-0 opacity-0" : "scale-100 opacity-100",
        )}
        aria-label="Toggle AI advisor"
        tabIndex={open ? -1 : 0}
      >
        <Sparkles className="size-5" />
      </Button>

      {/* Mobile: full-height slide-in panel — dragging a small window doesn't work on touch screens */}
      <aside
        className={cn(
          "fixed inset-y-0 right-0 z-30 flex w-full flex-col border-l border-border bg-card shadow-2xl transition-transform duration-300 ease-out md:hidden",
          open ? "translate-x-0" : "translate-x-full",
        )}
        aria-hidden={!open}
        role={open ? "dialog" : undefined}
        aria-label="AI advisor"
      >
        <PanelHeader
          onClear={() => setMessages([])}
          onClose={() => setOpen(false)}
          hasMessages={messages.length > 0}
        />
        <PanelBody
          messages={messages}
          error={error}
          status={status}
          isStreamingLast={isStreamingLast}
          scrollAreaRef={scrollAreaRef}
          onSuggestion={submit}
        />
        <PanelInput
          input={input}
          setInput={setInput}
          onSubmit={handleSubmit}
          onKeyDown={handleKeyDown}
          textareaRef={textareaRef}
          busy={busy}
        />
      </aside>

      {/* Desktop: floating, draggable, resizable window */}
      {open && (
        <div
          className={cn(
            "fixed z-30 hidden flex-col overflow-hidden rounded-xl border border-border bg-card shadow-2xl md:flex",
            !interacting && "transition-[height] duration-200 ease-out",
          )}
          style={{
            left: geometry.x,
            top: geometry.y,
            width: geometry.width,
            height: minimized ? "auto" : geometry.height,
          }}
          role="dialog"
          aria-label="AI advisor"
        >
          <div onPointerDown={startDrag} className="cursor-grab touch-none active:cursor-grabbing">
            <PanelHeader
              onClear={() => setMessages([])}
              onClose={() => setOpen(false)}
              onMinimize={() => setMinimized((v) => !v)}
              minimized={minimized}
              hasMessages={messages.length > 0}
              draggable
            />
          </div>

          {!minimized && (
            <>
              <PanelBody
                messages={messages}
                error={error}
                status={status}
                isStreamingLast={isStreamingLast}
                scrollAreaRef={scrollAreaRef}
                onSuggestion={submit}
              />
              <PanelInput
                input={input}
                setInput={setInput}
                onSubmit={handleSubmit}
                onKeyDown={handleKeyDown}
                textareaRef={textareaRef}
                busy={busy}
              />
              <button
                type="button"
                onPointerDown={startResize}
                aria-label="Resize AI advisor window"
                className="absolute bottom-0 right-0 flex size-5 touch-none cursor-nwse-resize items-end justify-end p-0.5 text-muted-foreground/50 hover:text-muted-foreground"
              >
                <GripHorizontal className="size-3 rotate-45" />
              </button>
            </>
          )}
        </div>
      )}
    </>
  );
}

function PanelHeader({
  onClear,
  onClose,
  onMinimize,
  minimized,
  hasMessages,
  draggable,
}: {
  onClear: () => void;
  onClose: () => void;
  onMinimize?: () => void;
  minimized?: boolean;
  hasMessages: boolean;
  draggable?: boolean;
}) {
  return (
    <div className="flex items-center justify-between border-b border-border bg-card px-4 py-3">
      <div className="flex select-none items-center gap-2 font-medium">
        <span className="relative flex size-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-75" />
          <span className="relative inline-flex size-2 rounded-full bg-accent" />
        </span>
        <Sparkles className="size-4 text-primary" />
        AI Advisor
        {draggable && <span className="sr-only">— drag to move</span>}
      </div>
      <div className="flex items-center gap-1">
        {hasMessages && (
          <Button
            size="icon"
            variant="ghost"
            className="size-7"
            onClick={(e) => {
              e.stopPropagation();
              onClear();
            }}
            onPointerDown={(e) => e.stopPropagation()}
            aria-label="Start a new chat"
            title="New chat"
          >
            <RotateCcw className="size-3.5" />
          </Button>
        )}
        {onMinimize && (
          <Button
            size="icon"
            variant="ghost"
            className="size-7"
            onClick={(e) => {
              e.stopPropagation();
              onMinimize();
            }}
            onPointerDown={(e) => e.stopPropagation()}
            aria-label={minimized ? "Expand AI advisor" : "Minimize AI advisor"}
            title={minimized ? "Expand" : "Minimize"}
          >
            <Minus className="size-3.5" />
          </Button>
        )}
        <Button
          size="icon"
          variant="ghost"
          className="size-7"
          onClick={(e) => {
            e.stopPropagation();
            onClose();
          }}
          onPointerDown={(e) => e.stopPropagation()}
          aria-label="Close AI advisor"
        >
          <X className="size-3.5" />
        </Button>
      </div>
    </div>
  );
}

function PanelBody({
  messages,
  error,
  status,
  isStreamingLast,
  scrollAreaRef,
  onSuggestion,
}: {
  messages: ReturnType<typeof useChat>["messages"];
  error: Error | undefined;
  status: ReturnType<typeof useChat>["status"];
  isStreamingLast: boolean;
  scrollAreaRef: React.RefObject<HTMLDivElement | null>;
  onSuggestion: (text: string) => void;
}) {
  return (
    <div ref={scrollAreaRef} className="flex-1 overflow-y-auto px-4 py-4">
      {messages.length === 0 ? (
        <div className="flex h-full flex-col justify-center gap-4">
          <p className="text-sm text-muted-foreground">
            Ask about your net worth, cash flow, investments, goals, or
            retirement progress — I can look up your real numbers, or
            simulate increasing your SIP to see how much sooner you could
            hit FIRE.
          </p>
          <div className="flex flex-col gap-1.5">
            {SUGGESTIONS.map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                onClick={() => onSuggestion(suggestion)}
                className="rounded-lg border border-border px-3 py-2 text-left text-xs text-muted-foreground transition-colors hover:border-primary/40 hover:bg-primary/5 hover:text-foreground"
              >
                {suggestion}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {messages.map((message, index) => (
            <ChatMessage
              key={message.id}
              message={message}
              streaming={isStreamingLast && index === messages.length - 1}
            />
          ))}
          {status === "submitted" && <TypingIndicator />}
          {error && (
            <div className="max-w-[85%] rounded-2xl bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {error.message || "Something went wrong reaching the AI advisor. Please try again."}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function PanelInput({
  input,
  setInput,
  onSubmit,
  onKeyDown,
  textareaRef,
  busy,
}: {
  input: string;
  setInput: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onKeyDown: (event: KeyboardEvent<HTMLTextAreaElement>) => void;
  textareaRef: React.RefObject<HTMLTextAreaElement | null>;
  busy: boolean;
}) {
  return (
    <form onSubmit={onSubmit} className="flex items-end gap-2 border-t border-border p-3">
      <textarea
        ref={textareaRef}
        value={input}
        onChange={(event) => setInput(event.target.value)}
        onKeyDown={onKeyDown}
        placeholder="Ask your AI advisor…"
        disabled={busy}
        rows={1}
        className="flex-1 resize-none rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 disabled:opacity-50"
      />
      <Button
        type="submit"
        size="icon"
        aria-label="Send message"
        disabled={busy || !input.trim()}
        className="shrink-0"
      >
        <ArrowUp className="size-4" />
      </Button>
    </form>
  );
}
