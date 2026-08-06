"use client";

import { useState } from "react";
import { Archive } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatInr } from "@/server/domain/money";
import { isLiability, type Account } from "@/server/domain/account";
import { archiveAccountAction } from "./actions";

const ACCOUNT_TYPE_LABELS: Record<Account["type"], string> = {
  cash: "Cash",
  bank: "Bank Account",
  mutual_fund: "Mutual Fund",
  stock: "Stock",
  gold: "Gold",
  epf: "EPF",
  nps: "NPS",
  ppf: "PPF",
  real_estate: "Real Estate",
  crypto: "Crypto",
  loan: "Loan",
  credit_card: "Credit Card",
};

export function AccountList({ accounts }: { accounts: Account[] }) {
  const [pendingId, setPendingId] = useState<string | null>(null);

  async function handleArchive(id: string) {
    setPendingId(id);
    await archiveAccountAction(id);
    setPendingId(null);
  }

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {accounts.map((account) => (
        <Card key={account.id}>
          <CardContent className="flex items-start justify-between gap-2 py-4">
            <div>
              <div className="font-medium">{account.name}</div>
              <div className="mt-1 flex items-center gap-2">
                <Badge variant="secondary">
                  {ACCOUNT_TYPE_LABELS[account.type]}
                </Badge>
                {account.institution && (
                  <span className="text-xs text-muted-foreground">
                    {account.institution}
                  </span>
                )}
              </div>
              <div
                className={`text-numeric mt-2 text-lg font-semibold ${
                  isLiability(account) ? "text-destructive" : ""
                }`}
              >
                {isLiability(account) ? "-" : ""}
                {formatInr(account.currentBalance)}
              </div>
            </div>
            <Button
              size="icon"
              variant="ghost"
              onClick={() => handleArchive(account.id)}
              disabled={pendingId === account.id}
              aria-label={`Archive ${account.name}`}
            >
              <Archive className="size-4" />
            </Button>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
