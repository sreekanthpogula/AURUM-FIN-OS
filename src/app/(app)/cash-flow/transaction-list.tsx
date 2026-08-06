"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatInr } from "@/server/domain/money";
import type { Transaction } from "@/server/domain/transaction";
import type { Category } from "@/server/domain/category";
import { deleteTransactionAction } from "./actions";

export function TransactionList({
  transactions,
  categories,
}: {
  transactions: Transaction[];
  categories: Category[];
}) {
  const [pendingId, setPendingId] = useState<string | null>(null);

  async function handleDelete(id: string) {
    setPendingId(id);
    await deleteTransactionAction(id);
    setPendingId(null);
  }

  if (transactions.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        No transactions logged yet.
      </p>
    );
  }

  const sorted = [...transactions].sort(
    (a, b) => b.occurredAt.getTime() - a.occurredAt.getTime(),
  );

  return (
    <div className="divide-y divide-border">
      {sorted.slice(0, 15).map((tx) => {
        const category = categories.find((c) => c.id === tx.categoryId);
        return (
          <div key={tx.id} className="flex items-center justify-between gap-3 py-3">
            <div className="min-w-0 flex-1">
              <div className="truncate font-medium">
                {tx.description || category?.name || "Transaction"}
              </div>
              <div className="mt-0.5 flex items-center gap-2 text-xs text-muted-foreground">
                <span>
                  {tx.occurredAt.toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}
                </span>
                {category && <Badge variant="secondary">{category.name}</Badge>}
              </div>
            </div>
            <div
              className={`text-numeric shrink-0 font-semibold ${
                tx.amount > 0 ? "text-success" : "text-foreground"
              }`}
            >
              {tx.amount > 0 ? "+" : ""}
              {formatInr(tx.amount)}
            </div>
            <Button
              size="icon"
              variant="ghost"
              onClick={() => handleDelete(tx.id)}
              disabled={pendingId === tx.id}
              aria-label="Delete transaction"
            >
              <Trash2 className="size-4" />
            </Button>
          </div>
        );
      })}
    </div>
  );
}
