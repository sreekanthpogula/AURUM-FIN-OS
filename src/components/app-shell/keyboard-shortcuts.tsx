"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { NAV_ITEMS } from "./nav-items";

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target.isContentEditable;
}

/**
 * Single-key quick-nav (press a letter to jump to that module) plus a "?"
 * help dialog listing every shortcut. Disabled while typing in any field,
 * and while a dialog/sheet is already open (checked via aria-hidden on
 * this component's own container, which the app sets when a modal opens).
 */
export function KeyboardShortcuts() {
  const router = useRouter();
  const [helpOpen, setHelpOpen] = useState(false);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (isTypingTarget(event.target)) return;
      if (document.querySelector('[role="dialog"]')) return; // a dialog/sheet/palette is already open

      if (event.key === "?") {
        event.preventDefault();
        setHelpOpen(true);
        return;
      }

      const match = NAV_ITEMS.find((item) => item.shortcut === event.key.toLowerCase());
      if (match) {
        event.preventDefault();
        router.push(match.href);
      }
    }

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [router]);

  return (
    <Dialog open={helpOpen} onOpenChange={setHelpOpen}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Keyboard Shortcuts</DialogTitle>
        </DialogHeader>
        <div className="space-y-1 text-sm">
          <div className="flex items-center justify-between border-b border-border py-1.5">
            <span className="text-muted-foreground">Command palette</span>
            <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-xs">
              ⌘K
            </kbd>
          </div>
          <div className="flex items-center justify-between border-b border-border py-1.5">
            <span className="text-muted-foreground">This help dialog</span>
            <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-xs">
              ?
            </kbd>
          </div>
          {NAV_ITEMS.map((item) => (
            <div key={item.href} className="flex items-center justify-between py-1.5">
              <span className="text-muted-foreground">{item.label}</span>
              <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-xs uppercase">
                {item.shortcut}
              </kbd>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
