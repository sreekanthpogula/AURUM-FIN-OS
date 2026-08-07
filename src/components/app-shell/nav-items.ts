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
  FileText,
  Settings,
} from "lucide-react";

export const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, shortcut: "d" },
  { href: "/accounts", label: "Net Worth", icon: Wallet, shortcut: "n" },
  { href: "/cash-flow", label: "Cash Flow", icon: ArrowRightLeft, shortcut: "c" },
  { href: "/investments", label: "Investments", icon: TrendingUp, shortcut: "i" },
  { href: "/goals", label: "Goals", icon: Target, shortcut: "g" },
  { href: "/retirement", label: "Retirement", icon: PiggyBank, shortcut: "r" },
  { href: "/insurance", label: "Insurance", icon: ShieldCheck, shortcut: "u" },
  { href: "/tax", label: "Tax", icon: Receipt, shortcut: "t" },
  { href: "/home-buying", label: "Home Buying", icon: Home, shortcut: "h" },
  { href: "/child-planning", label: "Child Planning", icon: Baby, shortcut: "p" },
  { href: "/documents", label: "Documents", icon: FileText, shortcut: "o" },
  { href: "/settings", label: "Settings", icon: Settings, shortcut: "s" },
] as const;
