"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Bell, AlertTriangle, Info, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import type { Notification, NotificationSeverity } from "@/server/domain/notification";

const SEVERITY_ICON: Record<NotificationSeverity, typeof AlertCircle> = {
  critical: AlertCircle,
  warning: AlertTriangle,
  info: Info,
};

const SEVERITY_COLOR: Record<NotificationSeverity, string> = {
  critical: "text-destructive",
  warning: "text-warning",
  info: "text-primary",
};

export function NotificationBell() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/notifications")
      .then((res) => (res.ok ? res.json() : { notifications: [] }))
      .then((data) => {
        if (!cancelled) {
          setNotifications(data.notifications ?? []);
          setLoaded(true);
        }
      })
      .catch(() => {
        if (!cancelled) setLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button size="icon" variant="ghost" aria-label={`Notifications${notifications.length > 0 ? ` (${notifications.length})` : ""}`} className="relative">
            <Bell className="size-4" />
            {notifications.length > 0 && (
              <span className="absolute right-1 top-1 flex size-2 rounded-full bg-destructive" />
            )}
          </Button>
        }
      />
      <DropdownMenuContent align="end" className="w-80">
        <div className="border-b border-border px-3 py-2 text-sm font-medium">Notifications</div>
        {!loaded ? (
          <div className="px-3 py-4 text-sm text-muted-foreground">Loading…</div>
        ) : notifications.length === 0 ? (
          <div className="px-3 py-4 text-sm text-muted-foreground">
            Nothing needs your attention right now.
          </div>
        ) : (
          <div className="max-h-80 overflow-y-auto py-1">
            {notifications.map((n) => {
              const Icon = SEVERITY_ICON[n.severity];
              return (
                <Link
                  key={n.id}
                  href={n.href}
                  className="flex items-start gap-2.5 px-3 py-2.5 text-sm hover:bg-muted"
                >
                  <Icon className={cn("mt-0.5 size-4 shrink-0", SEVERITY_COLOR[n.severity])} />
                  <div className="min-w-0">
                    <div className="font-medium">{n.title}</div>
                    <div className="text-xs text-muted-foreground">{n.description}</div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
