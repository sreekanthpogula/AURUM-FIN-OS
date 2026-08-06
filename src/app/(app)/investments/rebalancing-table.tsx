import { Badge } from "@/components/ui/badge";
import { formatInr } from "@/server/domain/money";
import { ACCOUNT_TYPE_LABELS } from "@/server/domain/account";
import type { RebalancingSuggestion } from "@/server/domain/rebalancing";

const ACTION_LABELS: Record<RebalancingSuggestion["action"], string> = {
  buy: "Buy more",
  sell: "Reduce",
  hold: "On target",
};

const ACTION_VARIANT: Record<RebalancingSuggestion["action"], "default" | "secondary" | "destructive"> = {
  buy: "default",
  sell: "destructive",
  hold: "secondary",
};

export function RebalancingTable({ suggestions }: { suggestions: RebalancingSuggestion[] }) {
  if (suggestions.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Set a target allocation to see rebalancing suggestions.
      </p>
    );
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      <table className="w-full text-sm">
        <thead className="bg-muted/40 text-left text-xs text-muted-foreground">
          <tr>
            <th className="px-4 py-2 font-medium">Asset Class</th>
            <th className="px-4 py-2 text-right font-medium">Current</th>
            <th className="px-4 py-2 text-right font-medium">Target</th>
            <th className="px-4 py-2 text-right font-medium">Action</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {suggestions.map((s) => (
            <tr key={s.assetClass}>
              <td className="px-4 py-3 font-medium">{ACCOUNT_TYPE_LABELS[s.assetClass]}</td>
              <td className="text-numeric px-4 py-3 text-right">
                {(s.currentPercent * 100).toFixed(0)}%
              </td>
              <td className="text-numeric px-4 py-3 text-right">
                {(s.targetPercent * 100).toFixed(0)}%
              </td>
              <td className="px-4 py-3 text-right">
                <Badge variant={ACTION_VARIANT[s.action]}>
                  {ACTION_LABELS[s.action]}
                  {s.action !== "hold" && ` · ${formatInr(s.amount)}`}
                </Badge>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
