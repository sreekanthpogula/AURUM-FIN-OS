import Link from "next/link";
import {
  Wallet,
  TrendingUp,
  PiggyBank,
  ShieldCheck,
  Target,
  Landmark,
} from "lucide-react";
import { auth } from "@/auth";
import { AccountsService } from "@/server/application/accounts";
import { DrizzleAccountRepository } from "@/server/infrastructure/db/account-repository";
import { formatInr } from "@/server/domain/money";
import { KpiCard, KpiCardPlaceholder } from "@/components/dashboard/kpi-card";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default async function DashboardPage() {
  const session = await auth();
  const userId = session!.user.id;

  const accountsService = new AccountsService(new DrizzleAccountRepository());
  const [accounts, netWorth] = await Promise.all([
    accountsService.listAccounts(userId),
    accountsService.getNetWorthSummary(userId),
  ]);

  if (accounts.length === 0) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
        <h1 className="text-page-title mb-2">Welcome to AurumOS</h1>
        <p className="mb-6 max-w-md text-muted-foreground">
          Add your first account — cash, bank, mutual fund, EPF, anything —
          and your net worth dashboard comes alive.
        </p>
        <Button
          nativeButton={false}
          render={<Link href="/accounts">Add your first account</Link>}
        />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-page-title">Dashboard</h1>
        <p className="text-muted-foreground">
          Here&apos;s where your finances stand today.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Net Worth"
          value={formatInr(netWorth.netWorth)}
          icon={Landmark}
        />
        <KpiCard
          label="Total Assets"
          value={formatInr(netWorth.totalAssets)}
          icon={Wallet}
          accent="success"
        />
        <KpiCard
          label="Total Liabilities"
          value={formatInr(netWorth.totalLiabilities)}
          icon={ShieldCheck}
          accent="destructive"
        />
        <KpiCard
          label="Accounts Tracked"
          value={String(accounts.length)}
          icon={TrendingUp}
        />
        <KpiCardPlaceholder
          label="Monthly Savings Rate"
          icon={PiggyBank}
          comingIn="Coming with the Income & Expenses module"
        />
        <KpiCardPlaceholder
          label="FIRE Progress"
          icon={Target}
          comingIn="Coming with the Retirement module"
        />
        <KpiCardPlaceholder
          label="Financial Health Score"
          icon={ShieldCheck}
          comingIn="Coming once income + expenses are tracked"
        />
        <KpiCardPlaceholder
          label="Emergency Fund"
          icon={Wallet}
          comingIn="Coming with the Goals module"
        />
      </div>

      <Card>
        <CardContent className="flex items-center justify-between py-4">
          <div>
            <p className="font-medium">Allocation, trend charts, and the AI-generated insight feed</p>
            <p className="text-sm text-muted-foreground">
              Land in Phase 1–2 once there&apos;s enough history to chart —
              see docs/ROADMAP.md.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
