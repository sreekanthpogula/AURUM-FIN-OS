"use client";

import { useState } from "react";
import { Archive } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatInr } from "@/server/domain/money";
import { INSURANCE_TYPE_LABELS, type InsuranceType } from "@/server/domain/insurance";
import { archivePolicyAction } from "./actions";

export interface DisplayPolicy {
  id: string;
  type: InsuranceType;
  provider: string;
  coverAmount: number;
  premiumAmount: number;
  premiumFrequency: "monthly" | "yearly";
  maskedPolicyNumber: string | null;
  expiryDate: string | null;
}

export function PolicyList({ policies }: { policies: DisplayPolicy[] }) {
  const [pendingId, setPendingId] = useState<string | null>(null);

  async function handleArchive(id: string) {
    setPendingId(id);
    await archivePolicyAction(id);
    setPendingId(null);
  }

  if (policies.length === 0) {
    return <p className="text-sm text-muted-foreground">No policies added yet.</p>;
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {policies.map((policy) => (
        <Card key={policy.id}>
          <CardContent className="space-y-2 py-4">
            <div className="flex items-start justify-between">
              <div>
                <div className="font-medium">{policy.provider}</div>
                <Badge variant="secondary" className="mt-1">
                  {INSURANCE_TYPE_LABELS[policy.type]}
                </Badge>
              </div>
              <Button
                size="icon"
                variant="ghost"
                onClick={() => handleArchive(policy.id)}
                disabled={pendingId === policy.id}
                aria-label={`Archive ${policy.provider} policy`}
              >
                <Archive className="size-4" />
              </Button>
            </div>
            <div className="text-numeric text-lg font-semibold">
              {formatInr(policy.coverAmount)} cover
            </div>
            <div className="text-sm text-muted-foreground">
              {formatInr(policy.premiumAmount)} / {policy.premiumFrequency === "monthly" ? "mo" : "yr"}
            </div>
            {policy.maskedPolicyNumber && (
              <div className="text-xs text-muted-foreground">{policy.maskedPolicyNumber}</div>
            )}
            {policy.expiryDate && (
              <div className="text-xs text-muted-foreground">
                Expires {new Date(policy.expiryDate).toLocaleDateString("en-IN", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}
              </div>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
