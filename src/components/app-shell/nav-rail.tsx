"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Wallet,
  TrendingUp,
  Target,
  PiggyBank,
  ShieldCheck,
  Receipt,
  Home,
  Baby,
  ArrowRightLeft,
} from "lucide-react";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/accounts", label: "Net Worth", icon: Wallet },
  { href: "/cash-flow", label: "Cash Flow", icon: ArrowRightLeft },
  { href: "/investments", label: "Investments", icon: TrendingUp },
  { href: "/goals", label: "Goals", icon: Target },
  { href: "/retirement", label: "Retirement", icon: PiggyBank },
  { href: "/insurance", label: "Insurance", icon: ShieldCheck },
  { href: "/tax", label: "Tax", icon: Receipt },
  { href: "/home-buying", label: "Home Buying", icon: Home },
  { href: "/child-planning", label: "Child Planning", icon: Baby },
] as const;

export function NavRail() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Primary"
      className="hidden w-60 shrink-0 flex-col gap-1 border-r border-border bg-sidebar px-3 py-4 md:flex"
    >
      <div className="mb-4 px-2 text-lg font-semibold tracking-tight">
        AurumOS
      </div>
      {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
        const active = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
              active
                ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium"
                : "text-muted-foreground hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground",
            )}
          >
            <Icon className="size-4" aria-hidden />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
