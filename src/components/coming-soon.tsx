import type { LucideIcon } from "lucide-react";

export function ComingSoon({
  icon: Icon,
  title,
  description,
  phase,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  phase: string;
}) {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
      <div className="mb-4 rounded-2xl bg-primary/10 p-4 text-primary">
        <Icon className="size-8" aria-hidden />
      </div>
      <h1 className="text-page-title mb-2">{title}</h1>
      <p className="max-w-md text-muted-foreground">{description}</p>
      <p className="mt-4 text-xs text-muted-foreground/70">{phase} — see docs/ROADMAP.md</p>
    </div>
  );
}
