"use client";

import { Cell, Pie, PieChart } from "recharts";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { formatInr } from "@/server/domain/money";
import { ACCOUNT_TYPE_LABELS } from "@/server/domain/account";
import type { NetWorthBreakdownItem } from "@/server/domain/net-worth";

const PALETTE = [
  "var(--color-chart-1)",
  "var(--color-chart-2)",
  "var(--color-chart-3)",
  "var(--color-chart-4)",
  "var(--color-chart-5)",
];

export function AllocationChart({
  breakdown,
}: {
  breakdown: NetWorthBreakdownItem[];
}) {
  // Liabilities (negative totals) don't belong in an asset-allocation
  // donut — they're already broken out as their own KPI card.
  const assetBreakdown = breakdown.filter((item) => item.total > 0);

  const data = assetBreakdown.map((item, index) => ({
    type: item.type,
    label: ACCOUNT_TYPE_LABELS[item.type],
    value: item.total,
    fill: PALETTE[index % PALETTE.length],
  }));

  const chartConfig: ChartConfig = Object.fromEntries(
    assetBreakdown.map((item, index) => [
      item.type,
      { label: ACCOUNT_TYPE_LABELS[item.type], color: PALETTE[index % PALETTE.length] },
    ]),
  ) as ChartConfig;

  if (data.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-muted-foreground">
        No assets to show yet.
      </div>
    );
  }

  return (
    <ChartContainer config={chartConfig} className="aspect-auto h-64 w-full">
      <PieChart>
        <ChartTooltip
          content={
            <ChartTooltipContent
              nameKey="label"
              formatter={(value) => formatInr(value as number)}
            />
          }
        />
        <Pie data={data} dataKey="value" nameKey="label" innerRadius={56} strokeWidth={2}>
          {data.map((entry) => (
            <Cell key={entry.type} fill={entry.fill} />
          ))}
        </Pie>
      </PieChart>
    </ChartContainer>
  );
}
