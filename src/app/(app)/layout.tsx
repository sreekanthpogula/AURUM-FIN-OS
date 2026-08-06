import { NavRail } from "@/components/app-shell/nav-rail";
import { CommandPalette } from "@/components/app-shell/command-palette";
import { AiPanel } from "@/components/app-shell/ai-panel";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen">
      <NavRail />
      <main className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-6xl px-6 py-8 md:px-10">{children}</div>
      </main>
      <CommandPalette />
      <AiPanel />
    </div>
  );
}
