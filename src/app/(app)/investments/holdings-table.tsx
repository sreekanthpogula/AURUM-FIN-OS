"use client";

import { useState } from "react";
import { Archive } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatInr } from "@/server/domain/money";
import { ACCOUNT_TYPE_LABELS } from "@/server/domain/account";
import { RISK_BY_ACCOUNT_TYPE } from "@/server/domain/holding";
import type { HoldingWithMetrics } from "@/server/application/investments";
import { archiveHoldingAction } from "./actions";
import { UpdateNavDialog } from "./update-nav-dialog";

export function HoldingsTable({ holdings }: { holdings: HoldingWithMetrics[] }) {
  const [pendingId, setPendingId] = useState<string | null>(null);

  async function handleArchive(id: string) {
    setPendingId(id);
    await archiveHoldingAction(id);
    setPendingId(null);
  }

  if (holdings.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        No holdings yet. Add one to see XIRR, CAGR, and allocation.
      </p>
    );
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      <table className="w-full text-sm">
        <thead className="bg-muted/40 text-left text-xs text-muted-foreground">
          <tr>
            <th className="px-4 py-2 font-medium">Name</th>
            <th className="px-4 py-2 font-medium">Type</th>
            <th className="px-4 py-2 font-medium">Risk</th>
            <th className="px-4 py-2 text-right font-medium">Units</th>
            <th className="px-4 py-2 text-right font-medium">Current Value</th>
            <th className="px-4 py-2 text-right font-medium">Gain</th>
            <th className="px-4 py-2 text-right font-medium">CAGR</th>
            <th className="px-4 py-2" />
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {holdings.map((holding) => {
            const gainPositive = holding.unrealizedGain >= 0;
            const risk = RISK_BY_ACCOUNT_TYPE[holding.accountType];
            return (
              <tr key={holding.id}>
                <td className="px-4 py-3 font-medium">{holding.name}</td>
                <td className="px-4 py-3">
                  <Badge variant="secondary">{ACCOUNT_TYPE_LABELS[holding.accountType]}</Badge>
                </td>
                <td className="px-4 py-3 text-muted-foreground">{risk ?? "—"}</td>
                <td className="text-numeric px-4 py-3 text-right">
                  {holding.units.toLocaleString("en-IN", { maximumFractionDigits: 3 })}
                </td>
                <td className="text-numeric px-4 py-3 text-right font-medium">
                  {formatInr(holding.currentValue)}
                </td>
                <td
                  className={`text-numeric px-4 py-3 text-right ${
                    gainPositive ? "text-success" : "text-destructive"
                  }`}
                >
                  {gainPositive ? "+" : ""}
                  {formatInr(holding.unrealizedGain)}
                  {holding.unrealizedGainPercent !== null && (
                    <span className="ml-1 text-xs">
                      ({gainPositive ? "+" : ""}
                      {(holding.unrealizedGainPercent * 100).toFixed(1)}%)
                    </span>
                  )}
                </td>
                <td className="text-numeric px-4 py-3 text-right">
                  {holding.cagr === null ? "—" : `${(holding.cagr * 100).toFixed(1)}%`}
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center justify-end gap-1">
                    <UpdateNavDialog
                      holdingId={holding.id}
                      holdingName={holding.name}
                      currentNav={holding.currentNav}
                    />
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => handleArchive(holding.id)}
                      disabled={pendingId === holding.id}
                      aria-label={`Archive ${holding.name}`}
                    >
                      <Archive className="size-4" />
                    </Button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
