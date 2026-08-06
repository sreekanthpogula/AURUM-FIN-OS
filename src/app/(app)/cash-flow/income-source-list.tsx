"use client";

import { useState } from "react";
import { Archive } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatInr } from "@/server/domain/money";
import { INCOME_TYPE_LABELS, monthlyEquivalent, type IncomeSource } from "@/server/domain/income";
import { deactivateIncomeSourceAction } from "./actions";

export function IncomeSourceList({ sources }: { sources: IncomeSource[] }) {
  const [pendingId, setPendingId] = useState<string | null>(null);

  async function handleDeactivate(id: string) {
    setPendingId(id);
    await deactivateIncomeSourceAction(id);
    setPendingId(null);
  }

  if (sources.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        No income sources yet — add your salary or other income to unlock
        savings rate and health score.
      </p>
    );
  }

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {sources.map((source) => (
        <Card key={source.id}>
          <CardContent className="flex items-start justify-between gap-2 py-4">
            <div>
              <div className="font-medium">{source.name}</div>
              <div className="mt-1 flex items-center gap-2">
                <Badge variant="secondary">{INCOME_TYPE_LABELS[source.type]}</Badge>
                <span className="text-xs text-muted-foreground">
                  {source.frequency === "monthly"
                    ? "Monthly"
                    : source.frequency === "yearly"
                      ? "Yearly"
                      : "One-time"}
                </span>
              </div>
              <div className="text-numeric mt-2 text-lg font-semibold">
                {formatInr(source.amount)}
                {source.frequency !== "one_time" && (
                  <span className="ml-1 text-xs font-normal text-muted-foreground">
                    ({formatInr(monthlyEquivalent(source))}/mo)
                  </span>
                )}
              </div>
            </div>
            <Button
              size="icon"
              variant="ghost"
              onClick={() => handleDeactivate(source.id)}
              disabled={pendingId === source.id}
              aria-label={`Remove ${source.name}`}
            >
              <Archive className="size-4" />
            </Button>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
