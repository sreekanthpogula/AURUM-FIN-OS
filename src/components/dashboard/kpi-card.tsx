import type { LucideIcon } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface KpiCardProps {
  label: string;
  value: string;
  icon: LucideIcon;
  trend?: { value: string; positive: boolean };
  accent?: "primary" | "success" | "warning" | "destructive";
}

const ACCENT_CLASSES: Record<NonNullable<KpiCardProps["accent"]>, string> = {
  primary: "bg-primary/10 text-primary",
  success: "bg-success/10 text-success",
  warning: "bg-warning/10 text-warning",
  destructive: "bg-destructive/10 text-destructive",
};

export function KpiCard({
  label,
  value,
  icon: Icon,
  trend,
  accent = "primary",
}: KpiCardProps) {
  return (
    <Card className="border-border/60">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {label}
        </CardTitle>
        <div className={cn("rounded-lg p-1.5", ACCENT_CLASSES[accent])}>
          <Icon className="size-4" aria-hidden />
        </div>
      </CardHeader>
      <CardContent>
        <div
          className={cn(
            "text-numeric-lg",
            accent === "destructive" && "text-destructive",
          )}
        >
          {value}
        </div>
        {trend && (
          <p
            className={cn(
              "mt-1 text-xs",
              trend.positive ? "text-success" : "text-destructive",
            )}
          >
            {trend.value}
          </p>
        )}
      </CardContent>
    </Card>
  );
}

export function KpiCardPlaceholder({
  label,
  icon: Icon,
  comingIn,
}: {
  label: string;
  icon: LucideIcon;
  comingIn: string;
}) {
  return (
    <Card className="border-dashed border-border/60 bg-muted/20">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {label}
        </CardTitle>
        <div className="rounded-lg bg-muted p-1.5 text-muted-foreground">
          <Icon className="size-4" aria-hidden />
        </div>
      </CardHeader>
      <CardContent>
        <div className="text-numeric-lg text-muted-foreground/40">—</div>
        <p className="mt-1 text-xs text-muted-foreground">{comingIn}</p>
      </CardContent>
    </Card>
  );
}
